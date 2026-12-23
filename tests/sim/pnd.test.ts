import { describe, expect, it } from 'vitest';
import { createDefaultSave, deserialize, serialize } from '@/game/state/save';
import { createDefaultStructure, DEFAULT_ENGINE_SLOTS, getInstalledStructureSpecs } from '@/game/state/engine';
import { PARTS } from '@/game/data/parts';
import { AREAS, capacity, lock, projects, project, tick, unlock, RESEARCH_AREAS } from '@/game/data/development';
import { RESEARCH_DEFS } from '@/game/data/research';
import { getHandling, NEUTRAL_HANDLING } from '@/game/sim/handling';
import { runRace, type Strategy } from '@/game/sim/race';
import { getTrackById } from '@/game/data/tracks';
import { useAppStore } from '@/game/state/store';
import { STRUCTURE_SLOTS } from '@/game/types';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';

const typedRules = rules as Rules;
const strategy: Strategy = { start: 'médio', stops: {}, pace: {} };

describe('P&D, estrutura e dirigibilidade', () => {
  it('começa com peças básicas, estrutura básica e nenhum desenvolvimento', () => {
    const save = createDefaultSave(1);
    expect(save.schemaVersion).toBe(8);
    expect(save.research).toEqual({});
    for (const slot of DEFAULT_ENGINE_SLOTS) {
      expect(unlock[save.engine.parts[slot].specId]).toBeUndefined();
      expect(unlock[save.secondEngine.parts[slot].specId]).toBeUndefined();
    }
    for (const slot of STRUCTURE_SLOTS) {
      expect(unlock[save.structure.parts[slot].specId]).toBeUndefined();
    }
    expect(getHandling(save.structure, save.research)).toEqual(NEUTRAL_HANDLING);
    expect(getInstalledStructureSpecs(save.structure).every((s) =>
      (s.gripPct ?? 0) === 0 && (s.wearPct ?? 0) === 0 && (s.stabilityPct ?? 0) === 0)).toBe(true);
  });

  it('mantém um grafo de P&D íntegro, sem duplicatas nem ciclos', () => {
    const ids = projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(projects.length).toBeGreaterThan(75);
    expect(RESEARCH_DEFS.length).toBeGreaterThan(25);
    for (const area of RESEARCH_AREAS) expect(AREAS).toContain(area);
    for (const p of projects) {
      for (const need of p.needs) expect(ids).toContain(need);
    }
    for (const key of Object.keys(unlock)) expect(PARTS.some((p) => p.id === key)).toBe(true);
    const visited = new Set<string>();
    const stack = new Set<string>();
    const visit = (id: string) => {
      expect(stack.has(id)).toBe(false);
      if (visited.has(id)) return;
      stack.add(id);
      for (const need of project(id).needs) visit(need);
      stack.delete(id);
      visited.add(id);
    };
    for (const id of ids) visit(id);
    expect(visited.size).toBe(ids.length);
  });

  it('amplia bancadas e acelera pesquisas com infraestrutura', () => {
    const r0 = {};
    expect(capacity(r0)).toBe(1);
    expect(capacity({ lab: { status: 'done', progress: 100 } })).toBe(2);
    expect(capacity({ lab3: { status: 'done', progress: 100 } })).toBe(3);
    expect(capacity({ lab4: { status: 'done', progress: 100 } })).toBe(4);

    const base = { downforce: { status: 'active' as const, progress: 0 } };
    const fast = { ...base, tunelVento: { status: 'done' as const, progress: 100 } };
    expect(tick(fast, 3).downforce.progress).toBeGreaterThan(tick(base, 3).downforce.progress);
  });

  it('tecnologias e peças de estrutura melhoram tempo de volta e preservam pneus', () => {
    const save = createDefaultSave(7);
    const specs = [...Object.values(save.engine.parts).map((p) => PARTS.find((s) => s.id === p.specId)!)];
    const track = getTrackById(save.season.calendar[0].trackId)!;
    const before = runRace(save.engine, specs, typedRules, track, 123, strategy);
    const basicHandling = getHandling(save.structure, save.research);

    const upgraded = {
      ...save.structure,
      parts: {
        chassis: { ...save.structure.parts.chassis, specId: 'chassis-carbon' },
        suspension: { ...save.structure.parts.suspension, specId: 'susp-active' },
        brakes: { ...save.structure.parts.brakes, specId: 'brakes-carbon' },
        aero: { ...save.structure.parts.aero, specId: 'aero-diffuser' },
      },
    };
    const done = (progress: number) => ({ status: 'done' as const, progress });
    const research = {
      direcao: done(100), telemetria: done(100), controleTracao: done(100),
      gestaoPneus: done(100), asasAjustaveis: done(100),
    };
    const afterHandling = getHandling(upgraded, research);
    expect(afterHandling.gripPct).toBeGreaterThan(basicHandling.gripPct);
    expect(afterHandling.wearPct).toBeGreaterThan(basicHandling.wearPct);
    expect(afterHandling.stabilityPct).toBeGreaterThan(basicHandling.stabilityPct);

    const after = runRace(save.engine, specs, typedRules, track, 123, strategy, { handling: afterHandling });
    expect(after.failed).toBe(false);
    expect(after.totalTimeSec).toBeLessThan(before.totalTimeSec);
    expect(after.snapshots[19].tyreLife).toBeGreaterThan(before.snapshots[19].tyreLife);
  });

  it('compra e instala peças de estrutura e migra saves antigos', () => {
    useAppStore.getState().newGame(1);
    expect(lock(PARTS.find((p) => p.id === 'chassis-carbon')!, {}, 500000)).toContain('P&D');
    useAppStore.setState((s) => ({ save: { ...s.save, research: { monocoque: { status: 'done', progress: 100 } } } }));
    const receipt = useAppStore.getState().buyPart('chassis-aluminium');
    expect(receipt.ok).toBe(true);
    useAppStore.getState().installInventoryPart('chassis', useAppStore.getState().save.inventory.length - 1);
    expect(useAppStore.getState().save.structure.parts.chassis.specId).toBe('chassis-aluminium');
    expect(getHandling(useAppStore.getState().save.structure, {}).gripPct).toBeGreaterThan(0);

    const legacy = JSON.parse(serialize(createDefaultSave(1)));
    legacy.schemaVersion = 7;
    delete legacy.structure;
    const migrated = deserialize(JSON.stringify(legacy));
    expect(migrated.schemaVersion).toBe(8);
    expect(migrated.structure).toEqual(createDefaultStructure());
  });
});
