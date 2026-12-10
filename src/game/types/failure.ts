import type { FailureMode } from './part';

export type { FailureMode };

export type DominantFactor = 'thermal' | 'mechanical' | 'knock' | 'fatigue';

export interface FailureFactors {
  thermal: number;
  mechanical: number;
  knock: number;
  fatigue: number;
}

export interface FailureReport {
  mode: FailureMode;
  partSpecId: string;
  lap: number;
  cause: string;
  dominantFactor: DominantFactor;
  factors: FailureFactors;
  warnings: string[];
}
