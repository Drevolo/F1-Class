import type { PartSpec } from '@/game/types';
import rawParts from './parts.json';

export const PARTS = rawParts as PartSpec[];

export function getPartById(id: string): PartSpec | undefined {
  return PARTS.find((p) => p.id === id);
}

export function getPartsBySlot(slot: PartSpec['slot']): PartSpec[] {
  return PARTS.filter((p) => p.slot === slot);
}
