import { create } from 'zustand';
import { createDefaultSave, deserialize, serialize, type SaveGame } from './save';
import { createPartInstance } from './engine';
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
  setScreen: (screen: ScreenId) => set({ screen }),
}));
