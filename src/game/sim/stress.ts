import { STRUCTURE_SLOTS, type PartSpec, type StructureConfig } from '@/game/types';
import { getPartById } from '@/game/data/parts';
import type { HandlingProfile } from './handling';

/** How far the engine output exceeds the maximum load a part was designed for. */
export function powerOverstress(powerCv: number, spec?: PartSpec): number {
  if (!spec?.powerLimitCv || spec.powerLimitCv <= 0) return 0;
  return Math.max(0, powerCv / spec.powerLimitCv - 1);
}

/** Traction/braking capacity of the weakest link in the structural kit. */
export function tractionCapacity(
  structure: StructureConfig | undefined,
  handling?: HandlingProfile,
): number {
  if (!structure) return 1200;
  const weakest = Math.min(...STRUCTURE_SLOTS.map((slot) => {
    const spec = getPartById(structure.parts[slot]?.specId);
    return spec?.powerLimitCv ?? 1200;
  }));
  return weakest * (1 + (handling?.gripPct ?? 0) / 200);
}

/** Excess power that cannot be put on the ground (wheelspin / sliding). */
export function wheelspin(powerCv: number, tractionLimitCv: number): number {
  return Math.max(0, powerCv / Math.max(1, tractionLimitCv) - 1);
}
