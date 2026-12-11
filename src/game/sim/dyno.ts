import type { DynoCurve, DynoPoint, EngineConfig, PartSpec } from '@/game/types';
import { clamp } from './clamp';
import type { Rules } from './rules';

export function getDynoCurve(config: EngineConfig, specs: PartSpec[], rules: Rules): DynoCurve {
  const points: DynoPoint[] = [];
  const idle = rules.dyno.idleRpm;
  const redline = Math.max(config.redlineRpm, idle + rules.dyno.rpmStep);
  let peakPowerCv = 0;
  let peakTorqueNm = 0;

  for (let rpm = idle; rpm <= redline; rpm += rules.dyno.rpmStep) {
    const point = computePoint(rpm, config, specs, rules);
    points.push(point);
    if (point.powerCv > peakPowerCv) peakPowerCv = point.powerCv;
    if (point.torqueNm > peakTorqueNm) peakTorqueNm = point.torqueNm;
  }
  return { points, peakPowerCv, peakTorqueNm };
}

function computePoint(rpm: number, config: EngineConfig, specs: PartSpec[], rules: Rules): DynoPoint {
  const baseTorque = specs.reduce((sum, s) => sum + s.baseTorque, 0);
  const basePower = specs.reduce((sum, s) => sum + s.basePower, 0);
  const rpmRatio = rpm / Math.max(1, config.redlineRpm);
  const falloffStart = rules.dyno.torqueFalloffStart;
  const rpmMod =
    rpmRatio < falloffStart
      ? 0.75 + (rpmRatio / falloffStart) * 0.25
      : 1 - (rpmRatio - falloffStart) * 0.9;
  const afrMod = afrModifier(config.afr);
  const advanceMod = advanceModifier(config.advanceDeg);
  const boostCapacity = maxBoostCapacity(specs);
  const effectiveBoost = Math.min(Math.max(0, config.boostTarget), boostCapacity);
  const boostMod = 1 + effectiveBoost * 0.18;

  const torqueNm = Math.max(
    0,
    (baseTorque + basePower * 0.2) * clamp(rpmMod, 0.2, 1.05) * afrMod * advanceMod * boostMod,
  );
  const powerCv = Math.max(0, (torqueNm * rpm) / 7023);
  return { rpm, torqueNm: round2(torqueNm), powerCv: round2(powerCv) };
}

function maxBoostCapacity(specs: PartSpec[]): number {
  let max = 0;
  for (const s of specs) if (s.boostMax > max) max = s.boostMax;
  return max;
}

function afrModifier(afr: number): number {
  const delta = afr - 12.8;
  return clamp(1 - Math.abs(delta) * 0.03, 0.75, 1.02);
}

function advanceModifier(advance: number): number {
  const delta = advance - 28;
  return clamp(1 + delta * 0.004, 0.85, 1.08);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
