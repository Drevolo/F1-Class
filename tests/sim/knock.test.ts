import { describe, expect, it } from 'vitest';
import { computeKnock } from '@/game/sim/knock';
import type { KnockRules } from '@/game/sim/rules';

const rules: KnockRules = {
  afrLeanThreshold: 13.2,
  afrLeanPerUnit: 0.18,
  advanceThresholdDeg: 30,
  advancePerDeg: 0.04,
  tempThresholdC: 920,
  tempPer10C: 0.06,
};

describe('knock', () => {
  it('is low for safe settings', () => {
    const r = computeKnock({
      egtC: 850,
      afr: 12.5,
      advanceDeg: 28,
      rpm: 7000,
      redlineRpm: 7400,
      boostBar: 0.8,
      aspiration: 'turbo',
      rules,
    });
    expect(r.knockLevel).toBeLessThan(0.05);
  });

  it('rises with lean mixture and high advance', () => {
    const r = computeKnock({
      egtC: 980,
      afr: 14.0,
      advanceDeg: 38,
      rpm: 7400,
      redlineRpm: 7400,
      boostBar: 1.2,
      aspiration: 'turbo',
      rules,
    });
    expect(r.knockLevel).toBeGreaterThan(0.4);
  });
});
