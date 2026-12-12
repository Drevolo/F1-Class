import type { DynoCurve, DynoPoint, EngineConfig, PartSpec } from '@/game/types';
import { clamp } from './clamp';
import type { Rules } from './rules';
import { effectiveBoostAtRpm, getEngineProfile } from './engineProfile';

export function getDynoCurve(config: EngineConfig, specs: PartSpec[], rules: Rules): DynoCurve {
  const profile = getEngineProfile(config, specs);
  const points: DynoPoint[] = [];
  const idle = rules.dyno.idleRpm;
  const redline = Math.max(idle + rules.dyno.rpmStep, profile.redlineRpm);
  let peakPowerCv = 0;
  let peakTorqueNm = 0;

  for (let rpm = idle; rpm <= redline; rpm += rules.dyno.rpmStep) {
    const point = computePoint(rpm, config, specs, redline);
    points.push(point);
    if (point.powerCv > peakPowerCv) peakPowerCv = point.powerCv;
    if (point.torqueNm > peakTorqueNm) peakTorqueNm = point.torqueNm;
  }
  return { points, peakPowerCv, peakTorqueNm };
}

function computePoint(
  rpm: number,
  config: EngineConfig,
  specs: PartSpec[],
  redline: number,
): DynoPoint {
  const profile = getEngineProfile(config, specs);
  const baseTorque = specs.reduce((sum, s) => sum + s.baseTorque, 0);
  const basePower = specs.reduce((sum, s) => sum + s.basePower, 0);
  const rpmRatio = rpm / Math.max(1, redline);
  const torqueShape = torqueShapeFor(profile.layout, profile.aspiration, rpmRatio);
  const afrMod = afrModifier(config.afr, profile.aspiration);
  const advanceMod = advanceModifier(config.advanceDeg);
  const boost = effectiveBoostAtRpm(config.boostTarget, profile.boostCap, rpm, redline, profile.aspiration);
  const boostMod = 1 + boost * (profile.aspiration === 'turbo' ? 0.16 : 0);
  const displacementMod = 0.85 + profile.displacementL * 0.1;
  const friction = 1 - Math.max(0, rpmRatio - 0.85) * (profile.aspiration === 'turbo' ? 0.18 : 0.12);

  const torqueNm = Math.max(
    0,
    (baseTorque + basePower * 0.18) * displacementMod * torqueShape * afrMod * advanceMod * boostMod * friction,
  );
  const powerCv = Math.max(0, (torqueNm * rpm) / 7023);
  return { rpm, torqueNm: round2(torqueNm), powerCv: round2(powerCv) };
}

function torqueShapeFor(layout: string, aspiration: string, rpmRatio: number): number {
  if (aspiration === 'turbo') {
    const peak = layout === 'L4' ? 0.58 : 0.62;
    const width = 0.28;
    const mid = 1.02 - Math.pow((rpmRatio - peak) / width, 2) * 0.18;
    const low = 0.55 + rpmRatio * 0.35;
    return clamp(Math.max(low, mid), 0.45, 1.08);
  }
  const peak = layout === 'V8' ? 0.78 : 0.72;
  const width = 0.34;
  const base = 0.72 + rpmRatio * 0.3;
  const top = 1.05 - Math.pow(Math.max(0, rpmRatio - peak) / width, 2) * 0.22;
  return clamp(Math.min(1.1, base * top + 0.15), 0.45, 1.1);
}

function afrModifier(afr: number, aspiration: string): number {
  const target = aspiration === 'turbo' ? 12.2 : 13.0;
  const delta = afr - target;
  return clamp(1 - Math.abs(delta) * 0.03, 0.74, 1.02);
}

function advanceModifier(advance: number): number {
  const delta = advance - 28;
  return clamp(1 + delta * 0.004, 0.85, 1.08);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
