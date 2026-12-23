import type { PartInstance, PartSpec } from '@/game/types';
import { clamp } from './clamp';
import type { DamageRules } from './rules';

export interface DamageInput {
  part: PartInstance;
  spec: PartSpec;
  rpm: number;
  boostBar: number;
  tempC: number;
  coolantC?:number;
  knockLevel: number;
  /** Excess engine output relative to this part's rated capacity (0 = within spec). */
  overstress?: number;
  rules: DamageRules;
}

export interface DamageFactors {
  thermal: number;
  mechanical: number;
  knock: number;
  fatigue: number;
}

export interface DamageResult {
  part: PartInstance;
  failed: boolean;
  delta: number;
  load: number;
  factors: DamageFactors;
  warning: 'none' | 'warning' | 'critical';
}

export function applyWear(input: DamageInput): DamageResult {
  const { part, spec, rpm, boostBar, tempC, knockLevel, rules } = input;
  const rpmRatio = clamp(rpm / Math.max(1, spec.rpmLimit), 0, 1.5);
  const boostRatio = spec.boostMax > 0 ? clamp(boostBar / spec.boostMax, 0, 1.5) : 0;
  const tempRatio = clamp(tempC / Math.max(1, spec.tempMaxC), 0, 1.5);
  const knockTerm = clamp(knockLevel, 0, 1);

  const overstress = Math.max(0, input.overstress ?? 0);
  const mechanical = rules.wRpm * rpmRatio + rules.wBoost * boostRatio + 0.5 * overstress;
  const thermal = rules.wTemp * tempRatio + Math.max(0,(input.coolantC??0)-125)**2 * .002 + 0.3 * overstress;
  const knock = rules.wKnock * knockTerm;
  const fatigue = (0.05 * rpmRatio * (0.5 + boostRatio)) + 0.2 * overstress;
  const load = mechanical + thermal + knock;

  const delta = Math.pow(Math.max(0, load), rules.exponent) * spec.baseWear / Math.max(0.5, part.quality);
  const damage = Math.min(1.5, part.damage + delta);
  const failed = damage >= 1 - part.hiddenTolerance;

  let warning: DamageResult['warning'] = 'none';
  if (damage >= rules.criticalAt) warning = 'critical';
  else if (damage >= rules.warningAt) warning = 'warning';

  return {
    part: { ...part, damage, totalLaps: part.totalLaps + 1 },
    failed,
    delta,
    load,
    factors: { thermal, mechanical, knock, fatigue },
    warning,
  };
}
