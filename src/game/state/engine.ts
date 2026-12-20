import type { EngineConfig, PartInstance, PartSpec } from '@/game/types';
import { PARTS } from '@/game/data/parts';
import { createRng, randRange } from '@/game/sim/rng';
import { applyResearchBonuses, type ResearchProgress } from '@/game/data/research';

export const DEFAULT_ENGINE_SLOTS = [
  'block',
  'head',
  'pistons',
  'crankshaft',
  'intake',
  'turbo',
  'exhaust',
  'ecu',
  'radiator',
  'oilPump',
] as const;

// Baseline 1985: V6 Turbo 1.5L (regulamento 1985 permite 1.5T ou 3.0 NA)
const DEFAULT_PART_IDS: Record<(typeof DEFAULT_ENGINE_SLOTS)[number], string> = {
  block: 'block-v6t',
  head: 'head-v6t-stock',
  pistons: 'pistons-forged',
  crankshaft: 'crank-stock',
  intake: 'intake-injection-t',
  turbo: 'turbo-single',
  exhaust: 'exhaust-race',
  ecu: 'ecu-stock',
  radiator: 'radiator-std',
  oilPump: 'oil-stock',
};

export function createPartInstance(specId: string): PartInstance {
  return { specId, quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 };
}

// Deterministic "manufacturing tolerance" per purchase (not per tick).
export function createPurchasedPartInstance(
  specId: string,
  seed: number,
  purchaseIndex: number,
): PartInstance {
  const rng = createRng((seed ^ ((purchaseIndex + 1) * 2654435761)) >>> 0);
  const quality = Number(randRange(rng, 0.97, 1.03).toFixed(4));
  const hiddenTolerance = Number(randRange(rng, 0, 0.03).toFixed(4));
  return { specId, quality, damage: 0, hiddenTolerance, totalLaps: 0 };
}

export function createDefaultEngine(): EngineConfig {
  const parts: Record<string, PartInstance> = {};
  for (const slot of DEFAULT_ENGINE_SLOTS) {
    parts[slot] = createPartInstance(DEFAULT_PART_IDS[slot]);
  }
  return {
    parts,
    afr: 12.8,
    advanceDeg: 28,
    boostTarget: 0,
    redlineRpm: 7000,
  };
}

export function getInstalledSpecs(engine: EngineConfig): PartSpec[] {
  const specs: PartSpec[] = [];
  for (const slot of DEFAULT_ENGINE_SLOTS) {
    const inst = engine.parts[slot];
    if (!inst) continue;
    const spec = PARTS.find((p) => p.id === inst.specId);
    if (spec) specs.push(spec);
  }
  return specs;
}

/** Installed specs with completed P&D bonuses applied (use for sim/dyno/race). */
export function getEffectiveInstalledSpecs(
  engine: EngineConfig,
  research: Record<string, ResearchProgress>,
): PartSpec[] {
  return applyResearchBonuses(getInstalledSpecs(engine), research);
}

export function getSpecForSlot(engine: EngineConfig, slot: string): PartSpec | undefined {
  const inst = engine.parts[slot];
  if (!inst) return undefined;
  return PARTS.find((p) => p.id === inst.specId);
}
