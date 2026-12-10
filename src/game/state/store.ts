import { create } from 'zustand';
import { createDefaultSave, deserialize, serialize, type SaveGame } from './save';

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
  setScreen: (screen: ScreenId) => set({ screen }),
}));
