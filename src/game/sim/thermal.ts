import type { EngineState } from '@/game/types';
import { clamp } from './clamp';
import type { ThermalRules } from './rules';
import type { Aspiration } from './engineProfile';

export interface ThermalInput {
  state: EngineState;
  powerFactor: number;
  knock: number;
  afr: number;
  coolingFactor: number;
  speedFactor: number;
  tempMaxC: number;
  boostBar: number;
  aspiration: Aspiration;
  rules: ThermalRules;
}

export function stepThermal(input: ThermalInput): EngineState {
  const { state, powerFactor, knock, afr, coolingFactor, speedFactor, tempMaxC, boostBar, aspiration, rules } = input;
  const lean = Math.max(0, afr - rules.afrStoichRef);
  const boostHeat = aspiration === 'turbo' ? boostBar * 2.2 : 0;

  const heatGain = rules.kPower * powerFactor * 100 + rules.kKnock * knock * 0.6 + rules.kLean * lean + boostHeat;
  const cooling =
    rules.kCool * Math.max(0, state.tempC - rules.ambientC) * coolingFactor * speedFactor;
  const tempC = clamp(state.tempC + heatGain - cooling, rules.ambientC, tempMaxC * 1.2);

  const egtC =
    rules.baseEgtC +
    rules.egtPerPower * powerFactor +
    boostBar * (aspiration === 'turbo' ? 22 : 0) +
    rules.egtPerLean * Math.max(0, afr - (aspiration === 'turbo' ? 12.2 : 12.8)) * 10 +
    rules.egtPerKnock * knock * 0.6;

  // Oil pressure drops with heat and rises a bit with rpm represented by powerFactor.
  const heatPenalty = Math.max(0, (tempC - 95) / 260);
  const oilPressureBar = clamp(
    rules.oilPressureBase - heatPenalty + powerFactor * 0.4 - Math.max(0, boostBar - 1.4) * 0.05,
    rules.oilPressureMin,
    8,
  );

  const vibration = clamp(state.vibration * 0.85 + knock * 0.08 + Math.max(0, heatPenalty - 0.4) * 0.1, 0, 1);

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
