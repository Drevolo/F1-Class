export interface DamageRules {
  wRpm: number;
  wBoost: number;
  wTemp: number;
  wKnock: number;
  exponent: number;
  warningAt: number;
  criticalAt: number;
}

export interface ThermalRules {
  ambientC: number;
  baseEgtC: number;
  egtPerPower: number;
  egtPerLean: number;
  egtPerKnock: number;
  kPower: number;
  kKnock: number;
  kLean: number;
  kCool: number;
  afrStoichRef: number;
  oilPressureBase: number;
  oilPressureMin: number;
}

export interface KnockRules {
  afrLeanThreshold: number;
  afrLeanPerUnit: number;
  advanceThresholdDeg: number;
  advancePerDeg: number;
  tempThresholdC: number;
  tempPer10C: number;
}

export interface DynoRules {
  rpmStep: number;
  idleRpm: number;
  torqueFalloffStart: number;
}

export interface EnduranceRules {
  laps: number;
  lapSeconds: number;
  defaultRpm: number;
  coolingFactor: number;
  speedFactor: number;
}

export interface RaceRules {
  baseLapSeconds: number;
  stressRpmFactor: number;
}

export interface Rules {
  damage: DamageRules;
  thermal: ThermalRules;
  knock: KnockRules;
  dyno: DynoRules;
  endurance: EnduranceRules;
  race: RaceRules;
}
