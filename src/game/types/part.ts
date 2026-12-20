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
  | 'gearbox'
  | 'clutch'
  | 'tires'
  | 'aero'
  | 'radiator'
  | 'oilPump';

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
  baseWear: number;
}

export interface PartInstance {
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
