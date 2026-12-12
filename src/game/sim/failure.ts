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
      if (knockLevel > 0.2 || egtC > spec.tempMaxC * 0.95) return 'piston_melt';
      return 'ring_break';
    case 'head':
      if (rpmOver) return 'valve_float';
      return 'head_gasket';
    case 'crankshaft':
      return oilPressureBar < 1.5 || tempC > spec.tempMaxC ? 'bearing_spin' : 'crank_bearing';
    case 'turbo':
      return highBoost || egtC > spec.tempMaxC * 0.95 ? 'turbo_overspeed' : 'ring_break';
    case 'gearbox':
    case 'clutch':
      return 'gearbox_clutch';
    default:
      return 'ring_break';
  }
}

export function buildFailureReport(ctx: FailureContext): FailureReport {
  const mode = pickFailureMode(ctx);
  const factors = ctx.factors;
  const dominant = dominantFactor(factors);

  return {
    mode,
    partSpecId: ctx.spec.id,
    lap: ctx.lap,
    cause: buildCause(mode, dominant, ctx),
    dominantFactor: dominant,
    factors,
    warnings: ctx.warnings.slice(-6),
  };
}

export function dominantFactor(f: DamageFactors): FailureReport['dominantFactor'] {
  const entries: Array<[FailureReport['dominantFactor'], number]> = [
    ['thermal', f.thermal],
    ['mechanical', f.mechanical],
    ['knock', f.knock],
    ['fatigue', f.fatigue],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

function buildCause(mode: FailureMode, dominant: FailureReport['dominantFactor'], ctx: FailureContext): string {
  const base = MODE_LABELS[mode];
  const reason = {
    thermal: 'acúmulo térmico',
    mechanical: 'sobrecarga mecânica',
    knock: 'detonação',
    fatigue: 'fadiga acumulada',
  }[dominant];

  const detail = `Peça: ${ctx.spec.name} (slot ${ctx.spec.slot}, lap ${ctx.lap}). `
    + `RPM ${ctx.rpm.toFixed(0)}/${ctx.redlineRpm.toFixed(0)}, boost ${ctx.boostBar.toFixed(2)} bar, `
    + `temp. ${ctx.tempC.toFixed(0)}°C, EGT ${ctx.egtC.toFixed(0)}°C, `
    + `knock ${(ctx.knockLevel * 100).toFixed(0)}%, pressão de óleo ${ctx.oilPressureBar.toFixed(2)} bar.`;

  return `${base}. Causa dominante: ${reason}. ${detail} A falha foi consequência direta das condições de operação, não de sorte.`;
}
