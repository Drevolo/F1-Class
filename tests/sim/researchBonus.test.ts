import { describe, expect, it } from 'vitest';
import { applyResearchBonuses, getResearchEffectsSummary, isResearchDone } from '@/game/data/research';
import type { PartSpec } from '@/game/types';

const base: PartSpec[] = [
  { id: 'block-v6t', name: 'Bloco V6 Turbo 1500', slot: 'block', category: 'engine', basePower: 40, baseTorque: 45, rpmLimit: 11500, boostMax: 0, tempMaxC: 1180, reliability: 0.9, weightKg: 52, cost: 4200, baseWear: 0.0012 },
  { id: 'head-v6t-race', name: 'Cabe?ote', slot: 'head', category: 'engine', basePower: 40, baseTorque: 24, rpmLimit: 11800, boostMax: 0, tempMaxC: 1000, reliability: 0.83, weightKg: 15, cost: 3800, baseWear: 0.002 },
  { id: 'turbo-twin', name: 'Biturbo', slot: 'turbo', category: 'engine', basePower: 120, baseTorque: 110, rpmLimit: 160000, boostMax: 3.8, tempMaxC: 950, reliability: 0.76, weightKg: 22, cost: 8200, baseWear: 0.004 },
  { id: 'pistons-forged', name: 'Pist?es', slot: 'pistons', category: 'engine', basePower: 15, baseTorque: 15, rpmLimit: 11000, boostMax: 2.8, tempMaxC: 1050, reliability: 0.9, weightKg: 4.0, cost: 1900, baseWear: 0.0032 },
];

describe('research bonuses', () => {
  it('returns same specs when no research is done', () => {
    const out = applyResearchBonuses(base, {});
    expect(out).toBe(base);
  });

  it('applies completed project bonuses to matching slots without mutating input', () => {
    const progress = { fluxo: { status: 'done' as const, progress: 100 }, turbo: { status: 'done' as const, progress: 100 } };
    const out = applyResearchBonuses(base, progress);
    expect(out).not.toBe(base);
    const head = out.find((s) => s.slot === 'head')!;
    const turbo = out.find((s) => s.slot === 'turbo')!;
    const block = out.find((s) => s.slot === 'block')!;
    expect(head.basePower).toBeCloseTo(40 * 1.06, 5);
    expect(head.baseTorque).toBeCloseTo(24 * 1.04, 5);
    expect(turbo.basePower).toBeCloseTo(120 * 1.06, 5);
    expect(turbo.boostMax).toBeCloseTo(4.0, 5);
    // untouched slot stays equal
    expect(block).toEqual(base[0]);
    // input not mutated
    expect(base[1].basePower).toBe(40);
  });

  it('summarizes completed effects and treats 100% as done', () => {
    const summary = getResearchEffectsSummary({ injecao: { status: 'active', progress: 100 }, fluxo: { status: 'done', progress: 100 } });
    expect(isResearchDone({ injecao: { status: 'active', progress: 100 } }, 'injecao')).toBe(true);
    expect(summary.powerPct).toBe(10);
    expect(summary.torquePct).toBe(7);
  });
});
