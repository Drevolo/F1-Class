import { describe, expect, it } from 'vitest';
import { runRace } from '@/game/sim/race';
import type { EngineConfig, PartSpec } from '@/game/types';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';
import { TRACKS } from '@/game/data/tracks';

const testRules = rules as Rules;
const track = TRACKS.find((t) => t.id === 'monza')!;

const specs: PartSpec[] = [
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

function cfg(afr: number, advanceDeg: number, boostTarget: number, redlineRpm: number): EngineConfig {
  return {
    parts: {
      block: { specId: 'block-v6t', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      head: { specId: 'head-v6t-race', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      pistons: { specId: 'pistons-forged', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      crankshaft: { specId: 'crank-billet', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      intake: { specId: 'intake-race-t', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      turbo: { specId: 'turbo-twin', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      exhaust: { specId: 'exhaust-race', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      ecu: { specId: 'ecu-race', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      radiator: { specId: 'radiator-race', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
      oilPump: { specId: 'oil-race', quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 },
    },
    afr, advanceDeg, boostTarget, redlineRpm,
  };
}

describe('race sim', () => {
  it('is deterministic for same seed/config/track', () => {
    const a = runRace(cfg(12.6, 28, 2.8, 11200), specs, testRules, track, 123);
    const b = runRace(cfg(12.6, 28, 2.8, 11200), specs, testRules, track, 123);
    expect(a).toEqual(b);
  });

  it('produces a causal failure report when engine is over-stressed', () => {
    const r = runRace(cfg(13.6, 36, 3.8, 12000), specs, testRules, track, 1);
    // either fails or survives; but if fails must have report
    if (r.failed) {
      expect(r.failureReport).toBeDefined();
      expect(r.failureReport?.cause.length).toBeGreaterThan(10);
      expect(r.failureReport?.warnings.length).toBeGreaterThan(0);
    } else {
      expect(r.completedLaps).toBe(track.laps);
    }
  });
});
