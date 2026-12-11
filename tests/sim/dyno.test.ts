import { describe, expect, it } from 'vitest';
import { getDynoCurve } from '@/game/sim/dyno';
import type { EngineConfig, PartSpec } from '@/game/types';
import rules from '@/game/data/rules.json';

const specs: PartSpec[] = [
  {
    id: 'block',
    name: 'Bloco',
    slot: 'block',
    category: 'engine',
    basePower: 40,
    baseTorque: 60,
    rpmLimit: 9000,
    boostMax: 0,
    tempMaxC: 1200,
    reliability: 0.9,
    weightKg: 50,
    cost: 1000,
    baseWear: 0.001,
  },
  {
    id: 'head',
    name: 'Cabeçote',
    slot: 'head',
    category: 'engine',
    basePower: 30,
    baseTorque: 25,
    rpmLimit: 9000,
    boostMax: 0,
    tempMaxC: 1100,
    reliability: 0.9,
    weightKg: 20,
    cost: 1000,
    baseWear: 0.001,
  },
  {
    id: 'turbo-test',
    name: 'Turbo Teste',
    slot: 'turbo',
    category: 'engine',
    basePower: 30,
    baseTorque: 30,
    rpmLimit: 150000,
    boostMax: 1.5,
    tempMaxC: 980,
    reliability: 0.85,
    weightKg: 10,
    cost: 1000,
    baseWear: 0.002,
  },
];

const config: EngineConfig = {
  parts: {},
  afr: 12.8,
  advanceDeg: 28,
  boostTarget: 0.8,
  redlineRpm: 7500,
};

describe('dyno', () => {
  it('produces a curve with peak values', () => {
    const curve = getDynoCurve(config, specs, rules);
    expect(curve.points.length).toBeGreaterThan(5);
    expect(curve.peakPowerCv).toBeGreaterThan(0);
    expect(curve.peakTorqueNm).toBeGreaterThan(0);
  });

  it('more boost yields more power (when turbo supports it)', () => {
    const low = getDynoCurve({ ...config, boostTarget: 0.2 }, specs, rules);
    const high = getDynoCurve({ ...config, boostTarget: 1.2 }, specs, rules);
    expect(high.peakPowerCv).toBeGreaterThan(low.peakPowerCv);
  });
});
