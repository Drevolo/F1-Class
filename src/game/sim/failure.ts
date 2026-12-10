import type { FailureMode, FailureReport, PartSpec } from '@/game/types';
import type { DamageFactors } from './damage';

export interface FailureContext {
  spec: PartSpec;
  factors: DamageFactors;
  lap: number;
  rpm: number;
  redlineRpm: number;
  boostBar: number;
  tempC: number;
  egtC: number;
  knockLevel: number;
  oilPressureBar: number;
  warnings: string[];
}

const MODE_LABELS: Record<FailureMode, string> = {
  piston_melt: 'Fusão de pistão por detonação',
  ring_break: 'Quebra de anel por fadiga térmica',
  head_gasket: 'Junta do cabeçote comprometida por superaquecimento',
  valve_float: 'Flutuação/quebra de válvula por excesso de RPM',
  bearing_spin: 'Bronzina girou por falta de pressão de óleo',
  turbo_overspeed: 'Falha do turbo por overspeed/temperatura',
  crank_bearing: 'Falha de virabrequim/mancal por fadiga',
  gearbox_clutch: 'Falha de câmbio/embreagem por torque excessivo',
};

export function pickFailureMode(ctx: FailureContext): FailureMode {
  const { spec, knockLevel, tempC, egtC, rpm, redlineRpm, boostBar, oilPressureBar } = ctx;
  const rpmOver = rpm > redlineRpm * 0.98;
  const highBoost = spec.boostMax > 0 && boostBar > spec.boostMax * 0.95;

  switch (spec.slot) {
    case 'pistons':
      if (knockLevel > 0.25 || egtC > 940) return 'piston_melt';
      return 'ring_break';
    case 'head':
      if (rpmOver) return 'valve_float';
      return 'head_gasket';
    case 'block':
      return 'head_gasket';
    case 'turbo':
      return 'turbo_overspeed';
    case 'crankshaft':
      if (oilPressureBar < 1.5) return 'bearing_spin';
      return 'crank_bearing';
    case 'oilPump':
      return 'bearing_spin';
    case 'gearbox':
    case 'clutch':
      return 'gearbox_clutch';
    case 'radiator':
      return tempC > 120 ? 'head_gasket' : 'piston_melt';
    default:
      if (highBoost && egtC > 930) return 'piston_melt';
      return 'crank_bearing';
  }
}

export function dominantFactor(factors: DamageFactors): FailureReport['dominantFactor'] {
  const entries: Array<[FailureReport['dominantFactor'], number]> = [
    ['thermal', factors.thermal],
    ['mechanical', factors.mechanical],
    ['knock', factors.knock],
    ['fatigue', factors.fatigue],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export function buildFailureReport(ctx: FailureContext): FailureReport {
  const mode = pickFailureMode(ctx);
  const dominant = dominantFactor(ctx.factors);
  const cause = formatCause(mode, ctx, dominant);
  return {
    mode,
    partSpecId: ctx.spec.id,
    lap: ctx.lap,
    cause,
    dominantFactor: dominant,
    factors: { ...ctx.factors },
    warnings: [...ctx.warnings],
  };
}

function formatCause(mode: FailureMode, ctx: FailureContext, dominant: FailureReport['dominantFactor']): string {
  const base = MODE_LABELS[mode];
  const domLabel: Record<FailureReport['dominantFactor'], string> = {
    thermal: 'carga térmica',
    mechanical: 'esforço mecânico',
    knock: 'detonação',
    fatigue: 'fadiga',
  };
  return (
    `${base}. Peça: ${ctx.spec.name} (volta ${ctx.lap}). ` +
    `Fator dominante: ${domLabel[dominant]}. ` +
    `Leituras: EGT ${ctx.egtC.toFixed(0)}°C, temp. ${ctx.tempC.toFixed(0)}°C, ` +
    `AFR/boost contexto rpm ${ctx.rpm.toFixed(0)}, knock ${(ctx.knockLevel * 100).toFixed(0)}%, ` +
    `pressão de óleo ${ctx.oilPressureBar.toFixed(2)} bar. ` +
    `A falha foi consequência direta das condições de operação, não de sorte.`
  );
}
