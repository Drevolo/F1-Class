import type { EngineConfig, EngineState, PartInstance, PartSpec } from '@/game/types';
import { applyWear, type DamageFactors } from './damage';
import { buildFailureReport, type FailureContext } from './failure';
import { computeKnock } from './knock';
import { createRng } from './rng';
import type { Rules } from './rules';
import { createInitialEngineState, stepThermal } from './thermal';
import { clamp } from './clamp';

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
  // RNG created to lock determinism contract (future: ambient/sensor noise).
  createRng(seed);
  const laps = lapsOverride ?? rules.endurance.laps;
  // Stress test runs at configured redline (deterministic, matches spec examples).
  const rpm = Math.max(rules.dyno.idleRpm, config.redlineRpm);
  const boostCap = specs.reduce((m, s) => Math.max(m, s.boostMax), 0);
  const boost = Math.min(Math.max(0, config.boostTarget), boostCap);
  let state: EngineState = createInitialEngineState(rules.thermal);
  const parts = cloneParts(config.parts);
  const snapshots: EnduranceSnapshot[] = [];
  const factorHistory: Record<string, DamageFactors[]> = {};
  const warnings: string[] = [];
  const tempMaxC = maxTempMax(specs);

  for (let lap = 1; lap <= laps; lap += 1) {
    const powerFactor = clamp(rpm / Math.max(1, config.redlineRpm), 0.2, 1);
    const knock = computeKnock({
      egtC: state.egtC,
      afr: config.afr,
      advanceDeg: config.advanceDeg,
      rpm,
      redlineRpm: config.redlineRpm,
      boostBar: boost,
      rules: rules.knock,
    });

    state = stepThermal({
      state,
      powerFactor,
      knock: knock.knockLevel,
      afr: config.afr,
      coolingFactor: rules.endurance.coolingFactor,
      speedFactor: rules.endurance.speedFactor,
      tempMaxC,
      rules: rules.thermal,
    });
    state = { ...state, knockLevel: knock.knockLevel };

    collectWarnings(warnings, lap, knock.knockLevel, state, tempMaxC);

    const fail = stepDamage(parts, specs, config, rpm, boost, state, knock.knockLevel, rules, factorHistory, warnings, lap);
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
  config: EngineConfig,
  rpm: number,
  boostBar: number,
  state: EngineState,
  knockLevel: number,
  rules: Rules,
  history: Record<string, DamageFactors[]>,
  warnings: string[],
  lap: number,
): FailureContext | null {
  let ctx: FailureContext | null = null;
  for (const spec of specs) {
    const part = parts[spec.slot];
    if (!part) continue;
    const res = applyWear({
      part, spec, rpm,
      boostBar,
      tempC: state.tempC,
      knockLevel,
      rules: rules.damage,
    });
    parts[spec.slot] = res.part;
    const arr = history[spec.id] ?? (history[spec.id] = []);
    arr.push(res.factors);
    if (arr.length > 20) arr.shift();

    if (res.warning === 'warning') pushWarn(warnings, `Volta ${lap}: desgaste elevado em ${spec.name} (${pct(res.part.damage)}).`);
    if (res.warning === 'critical') pushWarn(warnings, `Volta ${lap}: desgaste crítico em ${spec.name} (${pct(res.part.damage)}).`);

    if (res.failed && !ctx) {
      ctx = {
        spec,
        factors: sumFactors(history[spec.id]),
        lap, rpm,
        redlineRpm: config.redlineRpm,
        boostBar,
        tempC: state.tempC,
        egtC: state.egtC,
        knockLevel,
        oilPressureBar: state.oilPressureBar,
        warnings: [...warnings],
      };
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
  return {
    lap, rpm,
    tempC: r2(state.tempC),
    egtC: r2(state.egtC),
    knock: r3(knock),
    oilPressureBar: r2(state.oilPressureBar),
    damageByPart: Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, r4(p.damage)])),
  };
}

function cloneParts(parts: Record<string, PartInstance>): Record<string, PartInstance> {
  const out: Record<string, PartInstance> = {};
  for (const [k, v] of Object.entries(parts)) out[k] = { ...v };
  return out;
}
function maxTempMax(specs: PartSpec[]): number {
  let max = 110;
  for (const s of specs) if (s.tempMaxC > max) max = s.tempMaxC;
  return max;
}
function sumFactors(list: DamageFactors[]): DamageFactors {
  const out: DamageFactors = { thermal: 0, mechanical: 0, knock: 0, fatigue: 0 };
  for (const f of list) { out.thermal += f.thermal; out.mechanical += f.mechanical; out.knock += f.knock; out.fatigue += f.fatigue; }
  return out;
}
function pushWarn(list: string[], msg: string): void { if (!list.includes(msg)) list.push(msg); }
function pct(v: number): string { return `${(v * 100).toFixed(0)}%`; }
function r2(n: number): number { return Math.round(n * 100) / 100; }
function r3(n: number): number { return Math.round(n * 1000) / 1000; }
function r4(n: number): number { return Math.round(n * 10000) / 10000; }
