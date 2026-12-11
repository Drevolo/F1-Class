import { create } from 'zustand';
import { createDefaultSave, deserialize, serialize, type SaveGame } from './save';
import { createPartInstance, createPurchasedPartInstance } from './engine';
import { getPartById } from '@/game/data/parts';
import { getEngineKitById } from '@/game/data/engineKits';
import type { PartInstance } from '@/game/types';

export type ScreenId =
  | 'workshop'
  | 'dyno'
  | 'garage'
  | 'rnd'
  | 'calendar'
  | 'race'
  | 'standings'
  | 'finance';

interface GameSlice {
  save: SaveGame;
  newGame: (seed: number) => void;
  load: (raw: string) => void;
  exportSave: () => string;
  setEnginePart: (slot: string, specId: string) => void;
  setTuning: (patch: Partial<Pick<SaveGame['engine'], 'afr' | 'advanceDeg' | 'boostTarget' | 'redlineRpm'>>) => void;
  applyEnduranceWear: (finalParts: Record<string, PartInstance>) => void;
  resetEngineWear: () => void;
  buyPart: (specId: string) => { ok: boolean; message: string };
  installInventoryPart: (slot: string, inventoryIndex: number) => void;
  applyEngineKit: (kitId: string) => void;
}

interface UiSlice {
  screen: ScreenId;
  setScreen: (screen: ScreenId) => void;
}

export type AppStore = GameSlice & UiSlice;

export const useAppStore = create<AppStore>((set, get) => ({
  save: createDefaultSave(1),
  screen: 'workshop',
  newGame: (seed: number) => set({ save: createDefaultSave(seed) }),
  load: (raw: string) => set({ save: deserialize(raw) }),
  exportSave: () => serialize(get().save),
  setEnginePart: (slot, specId) =>
    set((s) => ({
      save: {
        ...s.save,
        engine: {
          ...s.save.engine,
          parts: { ...s.save.engine.parts, [slot]: createPartInstance(specId) },
        },
      },
    })),
  setTuning: (patch) =>
    set((s) => ({ save: { ...s.save, engine: { ...s.save.engine, ...patch } } })),
  applyEnduranceWear: (finalParts) =>
    set((s) => ({
      save: {
        ...s.save,
        engine: { ...s.save.engine, parts: { ...finalParts } },
      },
    })),
  resetEngineWear: () =>
    set((s) => {
      const parts: Record<string, PartInstance> = {};
      for (const [slot, part] of Object.entries(s.save.engine.parts)) {
        parts[slot] = { ...part, damage: 0, totalLaps: 0 };
      }
      return { save: { ...s.save, engine: { ...s.save.engine, parts } } };
    }),
  buyPart: (specId: string) => {
    const spec = getPartById(specId);
    if (!spec) return { ok: false, message: 'Peça não encontrada.' };
    const s = get().save;
    if (s.team.cash < spec.cost) return { ok: false, message: 'Saldo insuficiente.' };
    const idx = s.purchaseCount;
    const instance = createPurchasedPartInstance(specId, s.seed, idx);
    set((state) => ({
      save: {
        ...state.save,
        purchaseCount: idx + 1,
        inventory: [...state.save.inventory, instance],
        team: {
          ...state.save.team,
          cash: state.save.team.cash - spec.cost,
          partsCost: state.save.team.partsCost + spec.cost,
        },
      },
    }));
    return { ok: true, message: `${spec.name} comprada.` };
  },
  installInventoryPart: (slot: string, inventoryIndex: number) =>
    set((state) => {
      const inv = [...state.save.inventory];
      const part = inv[inventoryIndex];
      if (!part) return state;
      const current = state.save.engine.parts[slot];
      inv.splice(inventoryIndex, 1);
      if (current) inv.push(current);
      return {
        save: {
          ...state.save,
          inventory: inv,
          engine: { ...state.save.engine, parts: { ...state.save.engine.parts, [slot]: part } },
        },
      };
    }),
  applyEngineKit: (kitId: string) =>
    set((state) => {
      const kit = getEngineKitById(kitId);
      if (!kit) return state;
      const parts: Record<string, PartInstance> = {};
      for (const [slot, inst] of Object.entries(kit.config.parts)) parts[slot] = { ...inst };
      return {
        save: {
          ...state.save,
          engine: {
            parts,
            afr: kit.config.afr,
            advanceDeg: kit.config.advanceDeg,
            boostTarget: kit.config.boostTarget,
            redlineRpm: kit.config.redlineRpm,
          },
        },
      };
    }),
  setScreen: (screen: ScreenId) => set({ screen }),
}));
