import {thermalLoad,targets} from './calibration';
import type { EngineConfig, EngineState, PartInstance, PartSpec } from '@/game/types';
import { applyWear, type DamageFactors } from './damage';
import { buildFailureReport, type FailureContext } from './failure';
import { computeKnock } from './knock';
import { createRng } from './rng';
import type { Rules } from './rules';
import { createInitialEngineState, stepThermal } from './thermal';

import { effectiveBoostAtRpm, getEngineProfile } from './engineProfile';

export interface EnduranceSnapshot {
  lap: number;
  rpm: number;
  tempC: number;
  egtC: number;
  knock: number;
  oilPressureBar: number;
  damageByPart: Record<string, number>;
}

export interface EnduranceResult {
  completedLaps: number;
  failed: boolean;
  failureReport?: ReturnType<typeof buildFailureReport>;
  snapshots: EnduranceSnapshot[];
  finalParts: Record<string, PartInstance>;
}

export function runEnduranceTest(
  config: EngineConfig,
  specs: PartSpec[],
  rules: Rules,
  seed: number,
  lapsOverride?: number,
): EnduranceResult {
  createRng(seed);
  const laps = lapsOverride ?? rules.endurance.laps;
  const profile = getEngineProfile(config, specs);
  const rpm = Math.max(rules.dyno.idleRpm, profile.redlineRpm);
  const boost = effectiveBoostAtRpm(config.boostTarget, profile.boostCap, rpm, profile.fullBoostRpm, profile.aspiration);
  let state: EngineState = createInitialEngineState(rules.thermal);
  const parts = cloneParts(config.parts);
  const snapshots: EnduranceSnapshot[] = [];
  const factorHistory: Record<string, DamageFactors[]> = {};
  const warnings: string[] = [];
  const tempMaxC = maxTempMax(specs);
  const radiator = (specs.find(s=>s.slot==='radiator')?.tempMaxC ?? 1300)/1300;

  for (let lap = 1; lap <= laps; lap += 1) {
    const powerFactor = thermalLoad(profile,rpm,boost);
    const burn=targets(profile,rpm,boost);
    const knock = computeKnock({
      egtC: state.egtC,
      afr: config.afr,
      advanceDeg: config.advanceDeg,
      rpm,
      redlineRpm: profile.redlineRpm,
      boostBar: boost,
      aspiration: profile.aspiration,
      rules: {...rules.knock,advanceThresholdDeg:burn.spark+1.8,afrLeanThreshold:burn.afr+(profile.aspiration==="turbo"?.85:.42)},
    });

    state = stepThermal({
      state,
      powerFactor,
      knock: knock.knockLevel,
      afr: config.afr,
      coolingFactor: radiator * rules.endurance.coolingFactor,
      speedFactor: rules.endurance.speedFactor,
      tempMaxC,
      boostBar: boost,
      aspiration: profile.aspiration,
      retard:Math.max(0,burn.spark-config.advanceDeg),rules: rules.thermal,
    });
    state = { ...state, knockLevel: knock.knockLevel };

    collectWarnings(warnings, lap, knock.knockLevel, state, tempMaxC);

    const fail = stepDamage(parts, specs, rpm, boost, state, knock.knockLevel, rules, factorHistory, warnings, lap, profile.redlineRpm);
    snapshots.push(snapshot(lap, rpm, state, knock.knockLevel, parts));

    if (fail) {
      const report = buildFailureReport(fail);
      return { completedLaps: lap, failed: true, failureReport: report, snapshots, finalParts: parts };
    }
  }

  return { completedLaps: laps, failed: false, snapshots, finalParts: parts };
}

function stepDamage(
  parts: Record<string, PartInstance>,
  specs: PartSpec[],
  rpm: number,
  boostBar: number,
  state: EngineState,
  knockLevel: number,
  rules: Rules,
  history: Record<string, DamageFactors[]>,
  warnings: string[],
  lap: number,
  redlineRpm: number,
): FailureContext | null {
  let ctx: FailureContext | null = null;
  for (const spec of specs) {
    if(spec.slot==='gearbox') continue; // Engine dyno runs off the car.
    const part = parts[spec.slot];
    if (!part) continue;
    const res = applyWear({ part, spec, rpm, boostBar, tempC: state.tempC, coolantC:state.tempC, knockLevel, rules: rules.damage });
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

function snapshot(lap: number, rpm: number, state: EngineState, knock: number, parts: Record<string, PartInstance>): EnduranceSnapshot {
  return { lap, rpm, tempC: r2(state.tempC), egtC: r2(state.egtC), knock: r3(knock), oilPressureBar: r2(state.oilPressureBar), damageByPart: Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, r4(p.damage)])) };
}

function cloneParts(parts: Record<string, PartInstance>): Record<string, PartInstance> {
  const out: Record<string, PartInstance> = {};
  for (const [k, v] of Object.entries(parts)) out[k] = { ...v };
  return out;
}
function maxTempMax(specs: PartSpec[]): number { let max = 110; for (const s of specs) if (s.tempMaxC > max) max = s.tempMaxC; return max; }
function sumFactors(list: DamageFactors[]): DamageFactors { const out: DamageFactors = { thermal: 0, mechanical: 0, knock: 0, fatigue: 0 }; for (const f of list) { out.thermal += f.thermal; out.mechanical += f.mechanical; out.knock += f.knock; out.fatigue += f.fatigue; } return out; }
function pushWarn(list: string[], msg: string): void { if (!list.includes(msg)) list.push(msg); }
function pct(v: number): string { return `${(v * 100).toFixed(0)}%`; }
function r2(n: number): number { return Math.round(n * 100) / 100; }
function r3(n: number): number { return Math.round(n * 1000) / 1000; }
function r4(n: number): number { return Math.round(n * 10000) / 10000; }
