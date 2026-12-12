import type { EngineConfig, PartSpec } from '@/game/types';

export type Aspiration = 'na' | 'turbo';
export type BlockLayout = 'L4' | 'V6' | 'V8' | 'UNK';

export interface EngineProfile {
  layout: BlockLayout;
  displacementL: number;
  cylinders: number;
  aspiration: Aspiration;
  turboCount: number;
  induction: 'carbs' | 'injection';
  redlineRpm: number;
  boostCap: number;
  label: string;
}

export function getEngineProfile(config: EngineConfig, specs: PartSpec[]): EngineProfile {
  const block = specs.find((s) => s.slot === 'block');
  const turbo = specs.find((s) => s.slot === 'turbo');
  const intake = specs.find((s) => s.slot === 'intake');
  const layout = inferLayout(block?.id ?? '');
  const displacementL = layout === 'V8' ? 3.0 : layout === 'UNK' ? 1.5 : 1.5;
  const cylinders = layout === 'V8' ? 8 : layout === 'V6' ? 6 : layout === 'L4' ? 4 : 6;
  const rawBoostCap = specs.reduce((m, s) => Math.max(m, s.boostMax), 0);
  const aspiration: Aspiration = rawBoostCap > 0 && turbo && turbo.id !== 'turbo-none' ? 'turbo' : 'na';
  const boostCap = aspiration === 'turbo' ? rawBoostCap : 0;
  const turboCount = !turbo || turbo.id === 'turbo-none' ? 0 : turbo.id.includes('twin') || turbo.id.includes('quali') ? 2 : 1;
  const redlineRpm = computeRedline(config, specs);
  const induction = intake?.id.includes('carbs') ? 'carbs' : 'injection';
  const label = `${displacementL.toFixed(1)}L ${layout} ${aspiration === 'turbo' ? 'Turbo' : 'Aspirado'}`;
  return { layout, displacementL, cylinders, aspiration, turboCount, induction, redlineRpm, boostCap, label };
}

export function computeRedline(config: EngineConfig, specs: PartSpec[]): number {
  const limits = specs.filter((s) => s.rpmLimit > 0 && s.rpmLimit < 50000).map((s) => s.rpmLimit);
  const partLimit = limits.length ? Math.min(...limits) : config.redlineRpm;
  return Math.min(config.redlineRpm, partLimit);
}

export function effectiveBoostAtRpm(targetBoost: number, boostCap: number, rpm: number, redlineRpm: number, aspiration: Aspiration): number {
  if (aspiration !== 'turbo' || boostCap <= 0) return 0;
  const target = Math.min(Math.max(0, targetBoost), boostCap);
  const spoolStart = redlineRpm * 0.35;
  const fullBoostRpm = redlineRpm * 0.72;
  if (rpm <= spoolStart) return target * 0.05;
  const t = Math.min(1, (rpm - spoolStart) / Math.max(1, fullBoostRpm - spoolStart));
  const spool = t * t * (3 - 2 * t);
  return target * (0.05 + 0.95 * spool);
}

function inferLayout(blockId: string): BlockLayout {
  if (blockId.includes('v8')) return 'V8';
  if (blockId.includes('v6')) return 'V6';
  if (blockId.includes('l4')) return 'L4';
  return 'UNK';
}
