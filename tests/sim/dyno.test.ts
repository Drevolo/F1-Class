import { describe, expect, it } from 'vitest';
import { getDynoCurve } from '@/game/sim/dyno';
import type { EngineConfig, PartSpec } from '@/game/types';
import rules from '@/game/data/rules.json';

const baseSpecs: PartSpec[] = [
  { id: 'block-v6t', name: 'Bloco V6 Turbo 1500', slot: 'block', category: 'engine', basePower: 40, baseTorque: 45, rpmLimit: 11500, boostMax: 0, tempMaxC: 1180, reliability: 0.9, weightKg: 52, cost: 4200, baseWear: 0.0012 },
  { id: 'head-v6t-race', name: 'Cabeçote V6T Competição', slot: 'head', category: 'engine', basePower: 40, baseTorque: 24, rpmLimit: 11800, boostMax: 0, tempMaxC: 1000, reliability: 0.83, weightKg: 15, cost: 3800, baseWear: 0.002 },
  { id: 'pistons-forged', name: 'Pistões Forjados', slot: 'pistons', category: 'engine', basePower: 15, baseTorque: 15, rpmLimit: 11000, boostMax: 2.8, tempMaxC: 1050, reliability: 0.9, weightKg: 4.0, cost: 1900, baseWear: 0.0032 },
  { id: 'crank-billet', name: 'Virabrequim Billet', slot: 'crankshaft', category: 'engine', basePower: 12, baseTorque: 34, rpmLimit: 12000, boostMax: 0, tempMaxC: 1200, reliability: 0.89, weightKg: 17, cost: 3800, baseWear: 0.0014 },
  { id: 'intake-race-t', name: 'Injeção de Corrida Turbo', slot: 'intake', category: 'engine', basePower: 42, baseTorque: 24, rpmLimit: 12500, boostMax: 0, tempMaxC: 1080, reliability: 0.84, weightKg: 8, cost: 4200, baseWear: 0.0015 },
  { id: 'turbo-twin', name: 'Biturbo (corrida)', slot: 'turbo', category: 'engine', basePower: 120, baseTorque: 110, rpmLimit: 160000, boostMax: 3.8, tempMaxC: 950, reliability: 0.76, weightKg: 22, cost: 8200, baseWear: 0.004 },
  { id: 'exhaust-race', name: 'Escape de Corrida', slot: 'exhaust', category: 'engine', basePower: 18, baseTorque: 12, rpmLimit: 13000, boostMax: 0, tempMaxC: 1080, reliability: 0.92, weightKg: 9, cost: 1600, baseWear: 0.001 },
  { id: 'ecu-race', name: 'Ignição Programável de Corrida', slot: 'ecu', category: 'engine', basePower: 14, baseTorque: 10, rpmLimit: 13000, boostMax: 0, tempMaxC: 1200, reliability: 0.93, weightKg: 1.0, cost: 2400, baseWear: 0.0004 },
  { id: 'radiator-race', name: 'Radiador de Alta Capacidade', slot: 'radiator', category: 'engine', basePower: -2, baseTorque: 0, rpmLimit: 200000, boostMax: 0, tempMaxC: 1450, reliability: 0.98, weightKg: 13, cost: 1400, baseWear: 0.0004 },
  { id: 'oil-race', name: 'Bomba de Óleo de Alto Fluxo', slot: 'oilPump', category: 'engine', basePower: -1, baseTorque: 0, rpmLimit: 12500, boostMax: 0, tempMaxC: 1350, reliability: 0.97, weightKg: 3.5, cost: 1100, baseWear: 0.0005 },
];

const config: EngineConfig = {
  parts: {}, afr: 12.6, advanceDeg: 28, boostTarget: 2.8, redlineRpm: 11200,
};

describe('dyno', () => {
  it('produces a curve with peak values', () => {
    const curve = getDynoCurve(config, baseSpecs, rules);
    expect(curve.points.length).toBeGreaterThan(5);
    expect(curve.peakPowerCv).toBeGreaterThan(0);
    expect(curve.peakTorqueNm).toBeGreaterThan(0);
  });

  it('more boost yields more power on turbo engines', () => {
    const low = getDynoCurve({ ...config, boostTarget: 0.8 }, baseSpecs, rules);
    const high = getDynoCurve({ ...config, boostTarget: 3.2 }, baseSpecs, rules);
    expect(high.peakPowerCv).toBeGreaterThan(low.peakPowerCv + 40);
  });

  it('aspirated NA build has no boost gain and a different curve shape', () => {
    const naSpecs = baseSpecs.map((s) => {
      if (s.slot === 'block') return { ...s, id: 'block-v8na', name: 'Bloco V8 Aspirado 3000', basePower: 55, baseTorque: 70, rpmLimit: 10800, reliability: 0.96 };
      if (s.slot === 'turbo') return { ...s, id: 'turbo-none', name: 'Sem Turbo', basePower: 0, baseTorque: 0, boostMax: 0, baseWear: 0, reliability: 0.99, weightKg: 0 };
      if (s.slot === 'intake') return { ...s, id: 'intake-carbs-na', name: 'Carburadores NA (V8)', basePower: 18, baseTorque: 16 };
      return s;
    });
    const na = getDynoCurve({ ...config, boostTarget: 0, redlineRpm: 10500, afr: 13.0 }, naSpecs, rules);
    const naBoost = getDynoCurve({ ...config, boostTarget: 3.0, redlineRpm: 10500, afr: 13.0 }, naSpecs, rules);
    expect(naBoost.peakPowerCv).toBeCloseTo(na.peakPowerCv, 2);
    expect(na.peakTorqueNm).toBeGreaterThan(0);
  });
});
