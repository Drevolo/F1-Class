import type { EngineConfig } from './engine';
import type { PartInstance, StructureSlot } from './part';

export interface CarConfig {
  id: string;
  name: string;
  engine: EngineConfig;
  chassisId: string;
  gearboxId: string;
  tireId: string;
  aeroId: string;
}

/** Shared structural setup of the two cars (chassis, suspension, brakes, aero). */
export interface StructureConfig {
  parts: Record<StructureSlot, PartInstance>;
}
