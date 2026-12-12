import { clamp } from './clamp';
import type { KnockRules } from './rules';
import type { Aspiration } from './engineProfile';

export interface KnockInput {
  egtC: number;
  afr: number;
  advanceDeg: number;
  rpm: number;
  redlineRpm: number;
  boostBar: number;
  aspiration: Aspiration;
  rules: KnockRules;
}

export interface KnockResult {
  knockLevel: number;
  warning: boolean;
}

export function computeKnock(input: KnockInput): KnockResult {
  const { egtC, afr, advanceDeg, rpm, redlineRpm, boostBar, aspiration, rules } = input;
  const leanThreshold = aspiration === 'turbo' ? rules.afrLeanThreshold - 0.4 : rules.afrLeanThreshold;
  const leanTerm = Math.max(0, afr - leanThreshold) * rules.afrLeanPerUnit;
  const advanceTerm = Math.max(0, advanceDeg - rules.advanceThresholdDeg) * rules.advancePerDeg;
  const tempTerm = Math.max(0, (egtC - rules.tempThresholdC) / 10) * rules.tempPer10C;
  const rpmTerm = redlineRpm > 0 ? Math.max(0, (rpm - redlineRpm) / redlineRpm) * 0.12 : 0;
  const boostSensitivity = aspiration === 'turbo' ? 0.07 : 0.01;
  const boostTerm = Math.max(0, boostBar - (aspiration === 'turbo' ? 1.0 : 0)) * boostSensitivity;

  const knockLevel = clamp(leanTerm + advanceTerm + tempTerm + rpmTerm + boostTerm, 0, 1);
  return { knockLevel, warning: knockLevel > 0.15 };
}
