import { describe, expect, it } from 'vitest';
import { applyWear } from '@/game/sim/damage';
import type { PartInstance, PartSpec } from '@/game/types';
import rules from '@/game/data/rules.json';

const spec: PartSpec = {
  id: 'piston-test',
  name: 'Pistão Teste',
  slot: 'pistons',
  category: 'engine',
  basePower: 20,
  baseTorque: 20,
  rpmLimit: 8000,
  boostMax: 1.2,
  tempMaxC: 1100,
  reliability: 0.8,
  weightKg: 1,
  cost: 100,
  baseWear: 0.004,
};

const basePart: PartInstance = {
  specId: 'piston-test',
  quality: 1,
  damage: 0,
  hiddenTolerance: 0.01,
  totalLaps: 0,
};

describe('damage', () => {
  it('is deterministic for same inputs', () => {
    const a = applyWear({
      part: basePart,
      spec,
      rpm: 7400,
      boostBar: 1.0,
      tempC: 950,
      knockLevel: 0.4,
      rules: rules.damage,
    });
    const b = applyWear({
      part: basePart,
      spec,
      rpm: 7400,
      boostBar: 1.0,
      tempC: 950,
      knockLevel: 0.4,
      rules: rules.damage,
    });
    expect(a).toEqual(b);
  });

  it('accumulates more damage under higher load', () => {
    const safe = applyWear({
      part: basePart,
      spec,
      rpm: 5000,
      boostBar: 0.2,
      tempC: 700,
      knockLevel: 0,
      rules: rules.damage,
    });
    const harsh = applyWear({
      part: basePart,
      spec,
      rpm: 7800,
      boostBar: 1.2,
      tempC: 1000,
      knockLevel: 0.8,
      rules: rules.damage,
    });
    expect(harsh.delta).toBeGreaterThan(safe.delta);
    expect(harsh.part.damage).toBeGreaterThan(safe.part.damage);
  });
});
