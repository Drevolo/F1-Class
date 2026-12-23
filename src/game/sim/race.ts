import {thermalLoad,targets} from './calibration';
import {getDynoCurve} from './dyno';
import type { EngineConfig, EngineState, PartInstance, PartSpec, FailureReport, StructureConfig } from '@/game/types';
import { STRUCTURE_SLOTS } from '@/game/types';
import { getPartById } from '@/game/data/parts';
import { applyWear, type DamageFactors } from './damage';
import { buildFailureReport, type FailureContext } from './failure';
import { computeKnock } from './knock';
import { createRng } from './rng';
import type { Rules } from './rules';
import { createInitialEngineState, stepThermal } from './thermal';

import type { TrackData } from '@/game/data/tracks';
import { effectiveBoostAtRpm, getEngineProfile } from './engineProfile';
import { NEUTRAL_HANDLING, type HandlingProfile } from './handling';
import { powerOverstress, tractionCapacity, wheelspin } from './stress';

export type Tyre = 'macio' | 'médio' | 'duro';
export type Pace = 'poupar' | 'normal' | 'atacar';
export interface Strategy {
  next?: Tyre;
  start: Tyre;
  stops: Record<number, Tyre>;
  pace: Record<number, Pace>;
}
export interface Session {
  phase?:'qualifying'|'grid'|'race';
  clock?:number;
  lap: number;
  strategy: Strategy;
  second?: Strategy;
}

export interface RaceLapSnapshot {
  tyre: Tyre;
  tyreLife: number;
  pitSeconds: number;
  queue?: number;
  position: number;
  pace: Pace;
  lap: number;
  lapTimeSec: number;
  totalTimeSec: number;
  tempC: number;
  egtC: number;
  knock: number;
  oilPressureBar: number;
  maxDamage: number;
  rpm: number;
  boostBar: number;
}

export interface RaceResult {
  gridPosition: number;
  qualifyingTime: number;
  trackId: string;
  completedLaps: number;
  totalLaps: number;
  totalTimeSec: number;
  failed: boolean;
  failureReport?: FailureReport;
  snapshots: RaceLapSnapshot[];
  finalParts: Record<string, PartInstance>;
  finalStructure?: StructureConfig;
  position: number;
}

export function runRace(
  config: EngineConfig,
  specs: PartSpec[],
  rules: Rules,
  track: TrackData,
  seed: number,
  strategy: Strategy = { start: 'médio', stops: {}, pace: {} },
  perks:{pit?:number;life?:number;driver?:import('../state/drivers').Driver;handling?:HandlingProfile;structure?:StructureConfig}={},
): RaceResult {
  const handling: HandlingProfile = perks.handling ?? {
    ...NEUTRAL_HANDLING,
    pitSeconds: perks.pit ?? 0,
    tyreLife: perks.life ?? 1,
  };
  const pitRng = createRng(seed);

  let tyre = strategy.start;
  let pace: Pace = 'normal';
  let wear = 0;
  const compounds = {
    macio: { life: 25, delta: -1.15 },
    médio: { life: 39, delta: 0 },
    duro: { life: 56, delta: 0.85 },
  };
  const laps = track.laps;
  const profile = getEngineProfile(config, specs);
  const radiator = specs.find(s=>s.slot==='radiator');
  const cooling = (radiator?.tempMaxC ?? 1300) / 1300;
  const tempMaxC = specs.reduce((m, s) => Math.max(m, s.tempMaxC), 110);

  let state: EngineState = { ...createInitialEngineState(rules.thermal), tempC: track.baseTempC + 65 };
  const parts = cloneParts(config.parts);
  const structure = perks.structure ? { parts: cloneParts(perks.structure.parts) as StructureConfig['parts'] } : undefined;
  const snapshots: RaceLapSnapshot[] = [];
  const factorHistory: Record<string, DamageFactors[]> = {};
  const warnings: string[] = [];
  let totalTimeSec = 0;

  // Map measured peak power to the reference lap-time scale, with diminishing gains.
  const curve=getDynoCurve(config, specs, rules);
  const band=curve.points.filter(p=>p.rpm>=profile.redlineRpm*.68);
  const usable=.65*curve.peakPowerCv+.35*band.reduce((sum,p)=>sum+p.powerCv,0)/band.length;
  // Long straights reward power more than tight street sections.
  const power = 240 * Math.pow(usable / 425, 0.30 + (track.stress - 0.55) * 0.75);
  const d=perks.driver;
  const delta=d?(d.kg-70)*.03+(85-d.skill)*.037+(75-d.morale)*.009+[-.32,.14,-.3*track.stress,0][d.style]:0;
  const preservation=d?[.88,1.16,1,1.05][d.style]:1;
  const lapBase = (delta+(track.km/5)**0.78 * (1.3 - track.stress*.4) * lapTimeFor(power, track.stress, rules.race.baseLapSeconds, profile.layout))
    * (1 - handling.gripPct / 200);
  // Power beyond what the chassis, tyres and aero can transmit becomes wheelspin,
  // burning rubber and costing lap time instead of making the car faster.
  const slip = wheelspin(curve.peakPowerCv, tractionCapacity(structure, handling));
  const slipPenalty = Math.pow(slip, 1.35) * (3.5 + track.stress * 2) * (lapBase / 100);

  // A single qualifying flyer sets grid order and the start delay.
  const condition = Math.max(0, ...Object.values(parts).map(p=>p.damage));
  const qualifyingTime = lapBase * (1 + condition*0.08) + slipPenalty + compounds.macio.delta - 0.85;
  const startPosition=1; // The field simulation sets grid positions once all cars have run.
  for (let lap = 1; lap <= laps; lap += 1) {
    pace = strategy.pace[lap] ?? pace;
    const load = (pace === 'poupar' ? 0.88 : pace === 'atacar' ? 1.08 : 1)*(d?[1.025,.98,1,.99][d.style]:1);
    const rpm = Math.min(profile.redlineRpm,Math.max(rules.dyno.idleRpm,profile.redlineRpm * rules.race.stressRpmFactor * load));
    // Average load over the lap, including braking and partial throttle.
    const boost = (0.47 + track.stress * 0.24) * load * effectiveBoostAtRpm(config.boostTarget, profile.boostCap, rpm, profile.fullBoostRpm, profile.aspiration);
    const change = strategy.stops[lap];
    const variation=pitRng();
    const pitSeconds = change ? r2(16 - handling.pitSeconds + variation * 5) : 0;

    const compound = compounds[tyre];
    wear += load * load * (0.85 + track.stress * 0.2) * (track.km/5)**0.55 / (compound.life*handling.tyreLife*preservation*(1 + handling.wearPct / 100));
    const powerFactor = thermalLoad(profile,rpm,boost);
    const burn=targets(profile,rpm,boost);
    const knock = computeKnock({
      egtC: state.egtC, afr: config.afr, advanceDeg: config.advanceDeg,
      rpm, redlineRpm: profile.redlineRpm, boostBar: boost, aspiration: profile.aspiration, rules: {...rules.knock,advanceThresholdDeg:burn.spark+1.8,afrLeanThreshold:burn.afr+(profile.aspiration==="turbo"?.85:.42)},
    });

    state = stepThermal({
      state, powerFactor, knock: knock.knockLevel, afr: config.afr,
      coolingFactor: cooling * rules.endurance.coolingFactor * (1 - track.stress * 0.15),
      speedFactor: 0.9 + (1 - track.stress) * 0.2,
      tempMaxC, boostBar: boost, aspiration: profile.aspiration, retard:Math.max(0,burn.spark-config.advanceDeg),rules: rules.thermal,
    });
    state = { ...state, knockLevel: knock.knockLevel };
    collectWarnings(warnings, lap, knock.knockLevel, state, tempMaxC);

    const fail = stepDamage(parts, specs, curve.peakTorqueNm * load, rpm, boost, state, knock.knockLevel, rules, factorHistory, warnings, lap, profile.redlineRpm, curve.peakPowerCv);
    const maxDamage = Math.max(0, ...Object.values(parts).map((p) => p.damage));
    if (structure) {
      const stressFactor = 0.65 + track.stress * 0.8;
      for (const slot of STRUCTURE_SLOTS) {
        const part = structure.parts[slot];
        const spec = getPartById(part.specId);
        if (!spec) continue;
        const overstress = powerOverstress(curve.peakPowerCv, spec);
        const delta = spec.baseWear * stressFactor * load * (1 + maxDamage * 0.3 + 2.5 * Math.pow(overstress, 1.5)) / Math.max(0.5, part.quality);
        structure.parts[slot] = { ...part, damage: Math.min(1.5, part.damage + delta), totalLaps: part.totalLaps + 1 };
      }
    }
    const stability = 1 - handling.stabilityPct / 100;
    const structureDamage = structure ? Math.max(0, ...STRUCTURE_SLOTS.map(slot => structure.parts[slot].damage)) : 0;
    const degradation = (1.7 * wear ** 2 + Math.max(0, wear - 0.9) * 10) * (0.5 + 0.5 * stability) * (1 + slip * 1.2);
    const traffic = lap === 1 ? (startPosition-1)*0.55 : 0;
    const lapTimeSec = traffic + lapBase * (1 + (maxDamage * 0.08 + structureDamage * 0.12) * (0.5 + 0.5 * stability)) + compound.delta + degradation
      + slipPenalty + (pace === 'poupar' ? 1.35 : pace === 'atacar' ? -0.85 : 0) + pitSeconds;
    totalTimeSec += lapTimeSec;

    const position=1;
    if(change){tyre=change;wear=0}
    snapshots.push({
      tyre, tyreLife: Math.max(0, Math.round(100 * (1 - wear))), pitSeconds, position, pace,
      lap, lapTimeSec: Math.round(lapTimeSec*1000)/1000, totalTimeSec: r2(totalTimeSec),
      tempC: r2(state.tempC), egtC: r2(state.egtC), knock: r3(knock.knockLevel),
      oilPressureBar: r2(state.oilPressureBar), maxDamage: r4(maxDamage), rpm: Math.round(rpm), boostBar: r2(boost),
    });

    if (fail) {
      const report = buildFailureReport(fail);
      return { gridPosition:startPosition, qualifyingTime, trackId: track.id, completedLaps: lap, totalLaps: laps, totalTimeSec: r2(totalTimeSec), failed: true, failureReport: report, snapshots, finalParts: parts, finalStructure: structure, position: 0 };
    }
  }

  const position = snapshots[snapshots.length - 1].position;
  return { gridPosition:startPosition, qualifyingTime, trackId: track.id, completedLaps: laps, totalLaps: laps, totalTimeSec: r2(totalTimeSec), failed: false, snapshots, finalParts: parts, finalStructure: structure, position };
}

export function lapTimeFor(power: number, stress: number, baseLapSeconds: number, layout: string): number {
  const ref = 240;
  const factor = Math.pow(ref / Math.max(80, power), 0.18);
  const layoutFactor = layout === 'V8' ? 1.01 : layout === 'L4' ? 0.995 : 1;
  return baseLapSeconds * (0.85 + stress * 0.3) * factor * layoutFactor;
}

function stepDamage(
  parts: Record<string, PartInstance>, specs: PartSpec[], torque: number, rpm: number, boostBar: number,
  state: EngineState, knockLevel: number, rules: Rules, history: Record<string, DamageFactors[]>, warnings: string[], lap: number, redlineRpm: number, peakPowerCv: number,
): FailureContext | null {
  let ctx: FailureContext | null = null;
  for (const spec of specs) {
    const part = parts[spec.slot];
    if (!part) continue;
    const equivalentRpm = spec.torqueLimitNm ? spec.rpmLimit * torque / spec.torqueLimitNm : rpm;
    const res = applyWear({ part, spec, rpm:equivalentRpm, boostBar, tempC: state.tempC, coolantC:state.tempC, knockLevel,
      overstress: powerOverstress(peakPowerCv, spec), rules: rules.damage });
    parts[spec.slot] = res.part;
    const arr = history[spec.id] ?? (history[spec.id] = []);
    arr.push(res.factors);
    if (arr.length > 20) arr.shift();
    if (res.warning === 'warning') pushWarn(warnings, `Volta ${lap}: desgaste elevado em ${spec.name} (${pct(res.part.damage)}).`);
    if (res.warning === 'critical') pushWarn(warnings, `Volta ${lap}: desgaste crítico em ${spec.name} (${pct(res.part.damage)}).`);
    if (res.failed && !ctx) {
      ctx = { spec, factors: sumFactors(history[spec.id]), lap, rpm, redlineRpm, boostBar, tempC: state.tempC, egtC: state.egtC, knockLevel, oilPressureBar: state.oilPressureBar, warnings: [...warnings] };
    }
  }
  return ctx;
}

function collectWarnings(warnings: string[], lap: number, knock: number, state: EngineState, tempMaxC: number): void {
  if (knock > 0.15) pushWarn(warnings, `Volta ${lap}: detonação detectada (knock ${(knock * 100).toFixed(0)}%).`);
  if (state.tempC > tempMaxC * 0.95) pushWarn(warnings, `Volta ${lap}: temperatura crítica (${state.tempC.toFixed(0)}°C).`);
  if (state.oilPressureBar < 1.5) pushWarn(warnings, `Volta ${lap}: pressão de óleo baixa (${state.oilPressureBar.toFixed(2)} bar).`);
}

function cloneParts(parts: Record<string, PartInstance>): Record<string, PartInstance> { const out: Record<string, PartInstance> = {}; for (const [k, v] of Object.entries(parts)) out[k] = { ...v }; return out; }
function sumFactors(list: DamageFactors[]): DamageFactors { const out: DamageFactors = { thermal: 0, mechanical: 0, knock: 0, fatigue: 0 }; for (const f of list) { out.thermal += f.thermal; out.mechanical += f.mechanical; out.knock += f.knock; out.fatigue += f.fatigue; } return out; }
function pushWarn(list: string[], msg: string): void { if (!list.includes(msg)) list.push(msg); }
function pct(v: number): string { return `${(v * 100).toFixed(0)}%`; }
function r2(n: number): number { return Math.round(n * 100) / 100; }
function r3(n: number): number { return Math.round(n * 1000) / 1000; }
function r4(n: number): number { return Math.round(n * 10000) / 10000; }
