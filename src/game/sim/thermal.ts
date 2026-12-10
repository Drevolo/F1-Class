import type { EngineState } from '@/game/types';
import { clamp } from './clamp';
import type { ThermalRules } from './rules';

export interface ThermalInput {
  state: EngineState;
  powerFactor: number;
  knock: number;
  afr: number;
  coolingFactor: number;
  speedFactor: number;
  tempMaxC: number;
  rules: ThermalRules;
}

export function stepThermal(input: ThermalInput): EngineState {
  const { state, powerFactor, knock, afr, coolingFactor, speedFactor, tempMaxC, rules } = input;
  const lean = Math.max(0, afr - rules.afrStoichRef);

  const heatGain = rules.kPower * powerFactor * 100 + rules.kKnock * knock + rules.kLean * lean;
  const cooling =
    rules.kCool * Math.max(0, state.tempC - rules.ambientC) * coolingFactor * speedFactor;
  const tempC = clamp(state.tempC + heatGain - cooling, rules.ambientC, tempMaxC * 1.2);

  const egtC =
    rules.baseEgtC +
    rules.egtPerPower * powerFactor +
    rules.egtPerLean * Math.max(0, afr - 12.8) * 10 +
    rules.egtPerKnock * knock;

  // Oil pressure drops with heat and rises a bit with rpm represented by powerFactor.
  const heatPenalty = Math.max(0, (tempC - 90) / 220);
  const oilPressureBar = clamp(
    rules.oilPressureBase - heatPenalty + powerFactor * 0.4,
    rules.oilPressureMin,
    8,
  );

  const vibration = clamp(state.vibration * 0.85 + knock * 0.1 + Math.max(0, heatPenalty - 0.4) * 0.1, 0, 1);

  return {
    tempC,
    oilPressureBar,
    vibration,
    knockLevel: clamp(knock, 0, 1),
    egtC,
  };
}

export function createInitialEngineState(rules: ThermalRules): EngineState {
  return {
    tempC: rules.ambientC + 65,
    oilPressureBar: rules.oilPressureBase,
    vibration: 0.02,
    knockLevel: 0,
    egtC: rules.baseEgtC,
  };
}
