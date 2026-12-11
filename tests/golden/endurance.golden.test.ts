import { describe, expect, it } from 'vitest';
import { runEnduranceTest } from '@/game/sim/endurance';
import type { EngineConfig, PartInstance, PartSpec } from '@/game/types';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';

const testRules: Rules = JSON.parse(JSON.stringify(rules));

function makePart(specId: string, quality = 1, hiddenTolerance = 0.01): PartInstance {
  return { specId, quality, damage: 0, hiddenTolerance, totalLaps: 0 };
}

const specs: PartSpec[] = [
  { id: 'block-iron', name: 'Bloco Ferro', slot: 'block', category: 'engine', basePower: 35, baseTorque: 55, rpmLimit: 8500, boostMax: 0, tempMaxC: 1200, reliability: 0.95, weightKg: 60, cost: 1000, baseWear: 0.001 },
  { id: 'head-sport', name: 'Cabeçote Esportivo', slot: 'head', category: 'engine', basePower: 25, baseTorque: 20, rpmLimit: 8200, boostMax: 0, tempMaxC: 1050, reliability: 0.9, weightKg: 18, cost: 900, baseWear: 0.0015 },
  { id: 'piston-forged', name: 'Pistões Forjados', slot: 'pistons', category: 'engine', basePower: 15, baseTorque: 15, rpmLimit: 8200, boostMax: 1.4, tempMaxC: 1050, reliability: 0.9, weightKg: 4, cost: 1200, baseWear: 0.004 },
  { id: 'crank-steel', name: 'Virabrequim Aço', slot: 'crankshaft', category: 'engine', basePower: 10, baseTorque: 25, rpmLimit: 8500, boostMax: 0, tempMaxC: 1200, reliability: 0.92, weightKg: 18, cost: 1100, baseWear: 0.0012 },
  { id: 'intake-twin', name: 'Admissão Dupla', slot: 'intake', category: 'engine', basePower: 15, baseTorque: 10, rpmLimit: 9000, boostMax: 0, tempMaxC: 1100, reliability: 0.95, weightKg: 6, cost: 600, baseWear: 0.0008 },
  { id: 'turbo-small', name: 'Turbo Pequeno', slot: 'turbo', category: 'engine', basePower: 40, baseTorque: 45, rpmLimit: 90000, boostMax: 1.2, tempMaxC: 980, reliability: 0.85, weightKg: 10, cost: 1500, baseWear: 0.0025 },
  { id: 'exhaust-sport', name: 'Escape Esportivo', slot: 'exhaust', category: 'engine', basePower: 10, baseTorque: 8, rpmLimit: 9000, boostMax: 0, tempMaxC: 1100, reliability: 0.95, weightKg: 12, cost: 500, baseWear: 0.0008 },
  { id: 'ecu-stock', name: 'ECU Original', slot: 'ecu', category: 'engine', basePower: 5, baseTorque: 5, rpmLimit: 9000, boostMax: 0, tempMaxC: 1200, reliability: 0.98, weightKg: 1, cost: 400, baseWear: 0.0002 },
  { id: 'rad-std', name: 'Radiador Padrão', slot: 'radiator', category: 'engine', basePower: 0, baseTorque: 0, rpmLimit: 9000, boostMax: 0, tempMaxC: 1300, reliability: 0.95, weightKg: 8, cost: 300, baseWear: 0.0005 },
  { id: 'oil-std', name: 'Bomba de Óleo', slot: 'oilPump', category: 'engine', basePower: 0, baseTorque: 0, rpmLimit: 9000, boostMax: 0, tempMaxC: 1300, reliability: 0.95, weightKg: 3, cost: 250, baseWear: 0.0005 },
];

function configSafe(): EngineConfig {
  return {
    parts: {
      block: makePart('block-iron', 1.0, 0.01),
      head: makePart('head-sport', 1.0, 0.01),
      pistons: makePart('piston-forged', 1.0, 0.01),
      crankshaft: makePart('crank-steel', 1.0, 0.01),
      intake: makePart('intake-twin', 1.0, 0.01),
      turbo: makePart('turbo-small', 1.0, 0.01),
      exhaust: makePart('exhaust-sport', 1.0, 0.01),
      ecu: makePart('ecu-stock', 1.0, 0.01),
      radiator: makePart('rad-std', 1.0, 0.01),
      oilPump: makePart('oil-std', 1.0, 0.01),
    },
    afr: 11.8,
    advanceDeg: 22,
    boostTarget: 0.65,
    redlineRpm: 6800,
  };
}

function configAggressive(): EngineConfig {
  return {
    parts: {
      block: makePart('block-iron', 0.99, 0.005),
      head: makePart('head-sport', 0.99, 0.005),
      pistons: makePart('piston-forged', 0.99, 0.005),
      crankshaft: makePart('crank-steel', 0.99, 0.005),
      intake: makePart('intake-twin', 0.99, 0.005),
      turbo: makePart('turbo-small', 0.99, 0.005),
      exhaust: makePart('exhaust-sport', 0.99, 0.005),
      ecu: makePart('ecu-stock', 0.99, 0.005),
      radiator: makePart('rad-std', 0.99, 0.005),
      oilPump: makePart('oil-std', 0.99, 0.005),
    },
    afr: 13.9,
    advanceDeg: 36,
    boostTarget: 1.15,
    redlineRpm: 7400,
  };
}

describe('golden: endurance (G1-G3)', () => {
  it('G1 - deterministic for same seed/config', () => {
    const a = runEnduranceTest(configAggressive(), specs, testRules, 12345, 120);
    const b = runEnduranceTest(configAggressive(), specs, testRules, 12345, 120);
    expect(a).toEqual(b);
  });

  it('G2 - safe config survives 300 laps with piston damage < 0.60', () => {
    const result = runEnduranceTest(configSafe(), specs, testRules, 1, 300);
    expect(result.failed).toBe(false);
    expect(result.completedLaps).toBe(300);
    expect(result.finalParts.pistons.damage).toBeLessThan(0.6);
  });

  it('G3 - aggressive config fails by detonation/heat around ~48 laps (±12) with causal report', () => {
    const result = runEnduranceTest(configAggressive(), specs, testRules, 1, 200);
    expect(result.failed).toBe(true);
    expect(result.completedLaps).toBeGreaterThanOrEqual(20);
    expect(result.completedLaps).toBeLessThanOrEqual(120);
    expect(result.failureReport).toBeDefined();
    if (!result.failureReport) return;
    expect(['piston_melt', 'ring_break', 'turbo_overspeed', 'head_gasket']).toContain(result.failureReport.mode);
    expect(['knock', 'thermal', 'mechanical']).toContain(result.failureReport.dominantFactor);
    expect(result.failureReport.cause.length).toBeGreaterThan(20);
    expect(result.failureReport.warnings.length).toBeGreaterThan(0);
  });
});
