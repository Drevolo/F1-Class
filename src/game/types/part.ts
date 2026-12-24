export type PartCategory = 'engine' | 'chassis' | 'transmission' | 'tires' | 'aero';

export type PartSlot =
  | 'block'
  | 'head'
  | 'pistons'
  | 'crankshaft'
  | 'intake'
  | 'turbo'
  | 'exhaust'
  | 'ecu'
  | 'chassis'
  | 'suspension'
  | 'brakes'
  | 'gearbox'
  | 'clutch'
  | 'tires'
  | 'aero'
  | 'radiator'
  | 'oilPump';

export const STRUCTURE_SLOTS = ['chassis', 'suspension', 'brakes', 'aero'] as const;
export type StructureSlot = (typeof STRUCTURE_SLOTS)[number];

export type FailureMode =
  | 'piston_melt'
  | 'ring_break'
  | 'head_gasket'
  | 'valve_float'
  | 'bearing_spin'
  | 'turbo_overspeed'
  | 'crank_bearing'
  | 'gearbox_clutch';

export interface PartSpec {
  id: string;
  name: string;
  slot: PartSlot;
  category: PartCategory;
  basePower: number;
  baseTorque: number;
  rpmLimit: number;
  boostMax: number;
  tempMaxC: number;
  reliability: number;
  weightKg: number;
  cost: number;
  torqueLimitNm?: number;
  /** Maximum engine output this part is built to handle (cv). */
  powerLimitCv?: number;
  baseWear: number;
  /** Contribution to cornering grip (% lap time reduction). */
  gripPct?: number;
  /** Contribution to tyre preservation (% wear reduction). */
  wearPct?: number;
  /** Contribution to chassis stability (% degradation reduction). */
  stabilityPct?: number;
}

export interface PartInstance {
  bundled?: boolean; // Componente gratuito vinculado ao bloco
  specId: string;
  quality: number;
  damage: number;
  hiddenTolerance: number;
  totalLaps: number;
}

export interface PartState extends PartInstance {
  failed: boolean;
  failureMode?: FailureMode;
}
