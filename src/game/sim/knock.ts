import { clamp } from './clamp';
import type { KnockRules } from './rules';

export interface KnockInput {
  egtC: number;
  afr: number;
  advanceDeg: number;
  rpm: number;
  redlineRpm: number;
  rules: KnockRules;
}

export interface KnockResult {
  knockLevel: number;
  warning: boolean;
}

export function computeKnock(input: KnockInput): KnockResult {
  const { egtC, afr, advanceDeg, rpm, redlineRpm, rules } = input;
  const leanTerm = Math.max(0, afr - rules.afrLeanThreshold) * rules.afrLeanPerUnit;
  const advanceTerm = Math.max(0, advanceDeg - rules.advanceThresholdDeg) * rules.advancePerDeg;
  const tempTerm = Math.max(0, (egtC - rules.tempThresholdC) / 10) * rules.tempPer10C;
  const rpmTerm = redlineRpm > 0 ? Math.max(0, (rpm - redlineRpm) / redlineRpm) * 0.15 : 0;

  const knockLevel = clamp(leanTerm + advanceTerm + tempTerm + rpmTerm, 0, 1);
  return { knockLevel, warning: knockLevel > 0.15 };
}
