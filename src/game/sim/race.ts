import type { EngineConfig, EngineState, PartInstance, PartSpec, FailureReport } from '@/game/types';
import { applyWear, type DamageFactors } from './damage';
import { buildFailureReport, type FailureContext } from './failure';
import { computeKnock } from './knock';
import { createRng } from './rng';
import type { Rules } from './rules';
import { createInitialEngineState, stepThermal } from './thermal';
import { clamp } from './clamp';
import type { TrackData } from '@/game/data/tracks';
import { effectiveBoostAtRpm, getEngineProfile } from './engineProfile';

export interface RaceLapSnapshot {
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
  trackId: string;
  completedLaps: number;
  totalLaps: number;
  totalTimeSec: number;
  failed: boolean;
  failureReport?: FailureReport;
  snapshots: RaceLapSnapshot[];
  finalParts: Record<string, PartInstance>;
  position: number;
}

export function runRace(
  config: EngineConfig,
  specs: PartSpec[],
  rules: Rules,
  track: TrackData,
  seed: number,
): RaceResult {
  createRng(seed); // determinism contract
  const laps = track.laps;
  const profile = getEngineProfile(config, specs);
  const rpm = Math.max(rules.dyno.idleRpm, Math.min(profile.redlineRpm, config.redlineRpm) * rules.race.stressRpmFactor);
  const boost = effectiveBoostAtRpm(config.boostTarget, profile.boostCap, rpm, profile.redlineRpm, profile.aspiration);
  const tempMaxC = specs.reduce((m, s) => Math.max(m, s.tempMaxC), 110);

  let state: EngineState = { ...createInitialEngineState(rules.thermal), tempC: track.baseTempC + 65 };
  const parts = cloneParts(config.parts);
  const snapshots: RaceLapSnapshot[] = [];
  const factorHistory: Record<string, DamageFactors[]> = {};
  const warnings: string[] = [];
  let totalTimeSec = 0;

  const power = estimatePower(specs, config, profile.aspiration, profile.boostCap, profile.redlineRpm);
  const lapBase = lapTimeFor(power, track.stress, rules.race.baseLapSeconds, profile.layout);

  for (let lap = 1; lap <= laps; lap += 1) {
    const powerFactor = clamp(rpm / Math.max(1, profile.redlineRpm), 0.2, 1);
    const knock = computeKnock({
      egtC: state.egtC, afr: config.afr, advanceDeg: config.advanceDeg,
      rpm, redlineRpm: profile.redlineRpm, boostBar: boost, aspiration: profile.aspiration, rules: rules.knock,
    });

    state = stepThermal({
      state, powerFactor, knock: knock.knockLevel, afr: config.afr,
      coolingFactor: rules.endurance.coolingFactor * (1 - track.stress * 0.15),
      speedFactor: 0.9 + (1 - track.stress) * 0.2,
      tempMaxC, boostBar: boost, aspiration: profile.aspiration, rules: rules.thermal,
    });
    state = { ...state, knockLevel: knock.knockLevel };
    collectWarnings(warnings, lap, knock.knockLevel, state, tempMaxC);

    const fail = stepDamage(parts, specs, config, rpm, boost, state, knock.knockLevel, rules, factorHistory, warnings, lap, profile.redlineRpm);
    const maxDamage = Math.max(0, ...Object.values(parts).map((p) => p.damage));
    const lapTimeSec = lapBase * (1 + maxDamage * 0.08);
    totalTimeSec += lapTimeSec;

    snapshots.push({
      lap, lapTimeSec: r2(lapTimeSec), totalTimeSec: r2(totalTimeSec),
      tempC: r2(state.tempC), egtC: r2(state.egtC), knock: r3(knock.knockLevel),
      oilPressureBar: r2(state.oilPressureBar), maxDamage: r4(maxDamage), rpm: Math.round(rpm), boostBar: r2(boost),
    });

    if (fail) {
      const report = buildFailureReport(fail);
      return { trackId: track.id, completedLaps: lap, totalLaps: laps, totalTimeSec: r2(totalTimeSec), failed: true, failureReport: report, snapshots, finalParts: parts, position: 0 };
    }
  }

  const position = positionFromTime(totalTimeSec, laps, power, track.stress);
  return { trackId: track.id, completedLaps: laps, totalLaps: laps, totalTimeSec: r2(totalTimeSec), failed: false, snapshots, finalParts: parts, position };
}

function estimatePower(specs: PartSpec[], config: EngineConfig, aspiration: 'na' | 'turbo', boostCap: number, redlineRpm: number): number {
  const base = specs.reduce((sum, s) => sum + s.basePower * 0.7 + s.baseTorque * 0.3, 0);
  const rpmFactor = clamp(redlineRpm / 11000, 0.75, 1.2);
  const boost = effectiveBoostAtRpm(config.boostTarget, boostCap, redlineRpm * 0.9, redlineRpm, aspiration);
  return Math.max(50, base * rpmFactor * (1 + boost * 0.12));
}

function lapTimeFor(power: number, stress: number, baseLapSeconds: number, layout: string): number {
  const ref = 240;
  const factor = Math.pow(ref / Math.max(80, power), 0.28);
  const layoutFactor = layout === 'V8' ? 1.01 : layout === 'L4' ? 0.995 : 1;
  return baseLapSeconds * (0.85 + stress * 0.3) * factor * layoutFactor;
}

function positionFromTime(totalTimeSec: number, laps: number, power: number, stress: number): number {
  const ref = 240;
  const score = (power / ref) - (totalTimeSec / (laps * 100)) * 0.05 - stress * 0.01;
  if (score > 0.25) return 1;
  if (score > 0.15) return 2;
  if (score > 0.08) return 3;
  if (score > 0.02) return 4;
  if (score > -0.04) return 6;
  if (score > -0.1) return 8;
  return 10;
}

function stepDamage(
  parts: Record<string, PartInstance>, specs: PartSpec[], _config: EngineConfig, rpm: number, boostBar: number,
  state: EngineState, knockLevel: number, rules: Rules, history: Record<string, DamageFactors[]>, warnings: string[], lap: number, redlineRpm: number,
): FailureContext | null {
  let ctx: FailureContext | null = null;
  for (const spec of specs) {
    const part = parts[spec.slot];
    if (!part) continue;
    const res = applyWear({ part, spec, rpm, boostBar, tempC: state.tempC, knockLevel, rules: rules.damage });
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


