import type { PartInstance } from './part';

export interface EngineConfig {
  parts: Record<string, PartInstance>;
  afr: number;
  advanceDeg: number;
  boostTarget: number;
  redlineRpm: number;
}

export interface EngineState {
  tempC: number;
  oilPressureBar: number;
  vibration: number;
  knockLevel: number;
  egtC: number;
}

export interface DynoPoint {
  rpm: number;
  torqueNm: number;
  powerCv: number;
}

export interface DynoCurve {
  points: DynoPoint[];
  peakPowerCv: number;
  peakTorqueNm: number;
}
