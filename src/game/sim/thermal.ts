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
  retard?:number;
}

export function stepThermal(input: ThermalInput): EngineState {
  const { state, powerFactor, knock, afr, coolingFactor, speedFactor, tempMaxC, boostBar, aspiration, rules } = input;
  const lean = Math.max(0, afr - (aspiration==='na'?13.15:rules.afrStoichRef));
  const boostHeat = aspiration === 'turbo' ? boostBar * .32 : 0;

  const heatGain = rules.kPower * powerFactor * 31 + rules.kKnock * knock * 0.32 + rules.kLean * lean * .48 + boostHeat;
  const cooling =
    rules.kCool * Math.max(0, state.tempC - rules.ambientC) * coolingFactor * speedFactor;
  const tempC = clamp(state.tempC + (heatGain - cooling)*.34, rules.ambientC, tempMaxC * 1.2);

  const egtC =
    rules.baseEgtC +
    rules.egtPerPower * powerFactor +
    boostBar * (aspiration === 'turbo' ? 22 : 0) +
    (input.retard??0)*4 + rules.egtPerLean * Math.max(0, afr - (aspiration === 'turbo' ? 12.2 : 12.8)) * 4 +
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
