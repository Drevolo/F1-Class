import {targets} from './calibration';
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

  for (let rpm = idle; ; rpm = Math.min(redline,rpm+rules.dyno.rpmStep)) {
    const point = computePoint(rpm, config, specs);
    points.push(point);
    if (point.powerCv > peakPowerCv) peakPowerCv = point.powerCv;
    if (point.torqueNm > peakTorqueNm) peakTorqueNm = point.torqueNm;
    if(rpm>=redline)break;
  }
  return { points, peakPowerCv, peakTorqueNm };
}

function computePoint(
  rpm: number,
  config: EngineConfig,
  specs: PartSpec[],

): DynoPoint {
  const profile = getEngineProfile(config, specs);
  const baseTorque = specs.reduce((sum, s) => sum + s.baseTorque, 0);
  const basePower = specs.reduce((sum, s) => sum + s.basePower, 0);
  // Reference speed is tied to the gas path, not the selected limiter.
  const design=profile.layout==='L4'?10600:profile.layout==='V6'?11200:11000;
  const boost=effectiveBoostAtRpm(config.boostTarget,profile.boostCap,rpm,profile.fullBoostRpm,profile.aspiration);
  const target=targets(profile,rpm,boost);
  const mixture=clamp(1-.047*(config.afr-target.afr)**2,.65,1);
  const error=config.advanceDeg-target.spark;
  const ignition=clamp(1-(error>0?.0021:.0012)*error**2,.6,1);
  const turbo=profile.aspiration==='turbo';
  const ratio=rpm/design;
  const peak=profile.layout==='L4'?.63:turbo?.7:.79;
  const filling=clamp(1-.97*(ratio-peak)**2,.42,1);
  const loss=1-.10*ratio**2;
  const hardware=(baseTorque+.18*basePower)/(turbo?270:206);
  const pressure=(turbo?12.3:14.5)*(1+boost*.79)*hardware*filling*ignition*mixture;
  // 4-stroke BMEP in bar, displacement in litres, torque in N m.
  const torqueNm=Math.max(0,pressure*profile.displacementL*100/(4*Math.PI)*loss);
  const powerCv=torqueNm*rpm/7023.5;
  return {rpm,torqueNm:round2(torqueNm),powerCv:round2(powerCv)};
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
