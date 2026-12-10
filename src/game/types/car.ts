import type { EngineConfig } from './engine';

export interface CarConfig {
  id: string;
  name: string;
  engine: EngineConfig;
  chassisId: string;
  gearboxId: string;
  tireId: string;
  aeroId: string;
}
