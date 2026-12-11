import { describe, expect, it } from 'vitest';
import { createInitialEngineState, stepThermal } from '@/game/sim/thermal';
import rules from '@/game/data/rules.json';

describe('thermal', () => {
  it('heats up more under power and knock', () => {
    const initial = createInitialEngineState(rules.thermal);
    const cool = stepThermal({
      state: initial,
      powerFactor: 0.3,
      knock: 0,
      afr: 12.5,
      coolingFactor: 1,
      speedFactor: 1,
      tempMaxC: 1100,
      boostBar: 0,
      aspiration: 'na',
      rules: rules.thermal,
    });
    const hot = stepThermal({
      state: initial,
      powerFactor: 1,
      knock: 0.8,
      afr: 13.8,
      coolingFactor: 1,
      speedFactor: 1,
      tempMaxC: 1100,
      boostBar: 1.2,
      aspiration: 'turbo',
      rules: rules.thermal,
    });
    expect(hot.tempC).toBeGreaterThan(cool.tempC);
    expect(hot.egtC).toBeGreaterThan(cool.egtC);
  });

  it('respects ambient floor', () => {
    const initial = { ...createInitialEngineState(rules.thermal), tempC: 30 };
    const next = stepThermal({
      state: initial,
      powerFactor: 0,
      knock: 0,
      afr: 12.5,
      coolingFactor: 2,
      speedFactor: 2,
      tempMaxC: 1100,
      boostBar: 0,
      aspiration: 'na',
      rules: rules.thermal,
    });
    expect(next.tempC).toBeGreaterThanOrEqual(rules.thermal.ambientC);
  });
});
