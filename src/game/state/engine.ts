import type { EngineConfig, PartInstance, PartSpec } from '@/game/types';
import { PARTS } from '@/game/data/parts';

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

const DEFAULT_PART_IDS: Record<(typeof DEFAULT_ENGINE_SLOTS)[number], string> = {
  block: 'block-iron',
  head: 'head-stock',
  pistons: 'pistons-cast',
  crankshaft: 'crank-stock',
  intake: 'intake-single',
  turbo: 'turbo-none',
  exhaust: 'exhaust-stock',
  ecu: 'ecu-stock',
  radiator: 'radiator-std',
  oilPump: 'oil-stock',
};

export function createPartInstance(specId: string): PartInstance {
  return { specId, quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 };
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

export function getSpecForSlot(engine: EngineConfig, slot: string): PartSpec | undefined {
  const inst = engine.parts[slot];
  if (!inst) return undefined;
  return PARTS.find((p) => p.id === inst.specId);
}
