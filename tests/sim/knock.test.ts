import { describe, expect, it } from 'vitest';
import { computeKnock } from '@/game/sim/knock';
import rules from '@/game/data/rules.json';

describe('knock', () => {
  it('is zero for safe conditions', () => {
    const res = computeKnock({
      egtC: 750,
      afr: 12.5,
      advanceDeg: 28,
      rpm: 7000,
      redlineRpm: 7400,
      boostBar: 0.8,
      rules: rules.knock,
    });
    expect(res.knockLevel).toBe(0);
    expect(res.warning).toBe(false);
  });

  it('increases with lean afr, advance and heat', () => {
    const res = computeKnock({
      egtC: 980,
      afr: 13.9,
      advanceDeg: 36,
      rpm: 7400,
      redlineRpm: 7400,
      boostBar: 1.2,
      rules: rules.knock,
    });
    expect(res.knockLevel).toBeGreaterThan(0.3);
    expect(res.warning).toBe(true);
  });
});

