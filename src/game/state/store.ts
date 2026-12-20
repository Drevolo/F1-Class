import { create } from 'zustand';
import { createDefaultSave, deserialize, serialize, type SaveGame } from './save';
import { createPartInstance, createPurchasedPartInstance } from './engine';
import { getPartById } from '@/game/data/parts';
import { getEngineKitById } from '@/game/data/engineKits';
import type { PartInstance } from '@/game/types';
import type { RaceResultRecord } from '@/game/types/season';
import { RESEARCH_DEFS } from '@/game/data/research';

export type ScreenId =
  | 'dashboard' | 'workshop' | 'dyno' | 'garage' | 'rnd' | 'calendar' | 'race' | 'standings' | 'finance';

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
  recordRaceResult: (result: { trackId: string; position: number; totalTimeSec: number; failed: boolean }) => { ok: boolean; message: string };
  startResearch: (id: string) => { ok: boolean; message: string };
  advanceResearch: (id: string) => { ok: boolean; message: string };
}

interface UiSlice {
  screen: ScreenId;
  setScreen: (screen: ScreenId) => void;
}

export type AppStore = GameSlice & UiSlice;

const POINTS: Record<number, number> = { 1: 9, 2: 6, 3: 4, 4: 3, 5: 2, 6: 1 };
const PRIZE: Record<number, number> = { 1: 50000, 2: 35000, 3: 25000, 4: 15000, 5: 10000, 6: 5000 };

function researchDef(id: string) {
  return RESEARCH_DEFS.find((d) => d.id === id);
}
function researchDone(research: SaveGame['research'], id: string): boolean {
  const p = research[id];
  return p?.status === 'done' || (p?.progress ?? 0) >= 100;
}

export const useAppStore = create<AppStore>((set, get) => ({
  save: createDefaultSave(1),
  screen: 'dashboard',
  newGame: (seed: number) => set({ save: createDefaultSave(seed) }),
  load: (raw: string) => set({ save: deserialize(raw) }),
  exportSave: () => serialize(get().save),
  setEnginePart: (slot, specId) =>
    set((s) => ({
      save: { ...s.save, engine: { ...s.save.engine, parts: { ...s.save.engine.parts, [slot]: createPartInstance(specId) } } },
    })),
  setTuning: (patch) => set((s) => ({ save: { ...s.save, engine: { ...s.save.engine, ...patch } } })),
  applyEnduranceWear: (finalParts) => set((s) => ({ save: { ...s.save, engine: { ...s.save.engine, parts: { ...finalParts } } } })),
  resetEngineWear: () =>
    set((s) => {
      const parts: Record<string, PartInstance> = {};
      for (const [slot, part] of Object.entries(s.save.engine.parts)) parts[slot] = { ...part, damage: 0, totalLaps: 0 };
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
        team: { ...state.save.team, cash: state.save.team.cash - spec.cost, partsCost: state.save.team.partsCost + spec.cost },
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
      return { save: { ...state.save, inventory: inv, engine: { ...state.save.engine, parts: { ...state.save.engine.parts, [slot]: part } } } };
    }),
  applyEngineKit: (kitId: string) =>
    set((state) => {
      const kit = getEngineKitById(kitId);
      if (!kit) return state;
      const parts: Record<string, PartInstance> = {};
      for (const [slot, inst] of Object.entries(kit.config.parts)) parts[slot] = { ...inst };
      return { save: { ...state.save, engine: { parts, afr: kit.config.afr, advanceDeg: kit.config.advanceDeg, boostTarget: kit.config.boostTarget, redlineRpm: kit.config.redlineRpm } } };
    }),
  recordRaceResult: ({ trackId, position, totalTimeSec, failed }) => {
    const s = get().save;
    const entry = s.season.calendar.find((c) => c.round === s.season.round && c.trackId === trackId);
    if (!entry) return { ok: false, message: 'Etapa atual não encontrada.' };
    if (entry.completed) return { ok: false, message: 'Etapa já registrada.' };
    const pts = failed ? 0 : (POINTS[position] ?? 0);
    const prize = failed ? 0 : (PRIZE[position] ?? 0);
    const record: RaceResultRecord = { round: entry.round, trackId, position: failed ? 0 : position, points: pts, prizeMoney: prize, totalTimeSec, failed };
    const calendar = s.season.calendar.map((c) => (c.round === entry.round ? { ...c, completed: true } : c));
    const standings = s.season.standings.map((st) =>
      st.teamId === s.team.teamId
        ? { ...st, points: st.points + pts, wins: st.wins + (!failed && position === 1 ? 1 : 0) }
        : st,
    );
    const nextRound = Math.min(s.season.round + 1, calendar.length + 1);
    set((state) => ({
      save: {
        ...state.save,
        team: { ...state.save.team, cash: state.save.team.cash + prize, prizeMoney: state.save.team.prizeMoney + prize },
        season: { ...state.save.season, calendar, history: [...state.save.season.history, record], standings, round: nextRound },
      },
    }));
    return { ok: true, message: failed ? 'DNF registrado (0 pts).' : `Resultado registrado: P${position} (+${pts} pts, +$${prize}).` };
  },
  startResearch: (id: string) => {
    const def = researchDef(id);
    if (!def) return { ok: false, message: 'Projeto não encontrado.' };
    const s = get().save;
    const cur = s.research[id];
    if (cur?.status === 'done' || (cur?.progress ?? 0) >= 100) return { ok: false, message: 'Projeto já concluído.' };
    if (cur?.status === 'active') return { ok: false, message: 'Projeto já está em andamento.' };
    const active = Object.entries(s.research).find(([, p]) => p.status === 'active' && p.progress < 100);
    if (active) return { ok: false, message: 'Já existe um projeto ativo. Conclua-o antes.' };
    if (def.requirement) {
      const req = RESEARCH_DEFS.find((d) => d.title === def.requirement);
      if (req && !researchDone(s.research, req.id)) return { ok: false, message: `Requisito pendente: ${def.requirement}.` };
    }
    if (s.team.cash < def.cost) return { ok: false, message: 'Saldo insuficiente para iniciar a pesquisa.' };
    set((state) => ({
      save: {
        ...state.save,
        team: { ...state.save.team, cash: state.save.team.cash - def.cost },
        research: { ...state.save.research, [id]: { status: 'active', progress: 0 } },
      },
    }));
    return { ok: true, message: `${def.title} iniciada. Investimento debitado.` };
  },
  advanceResearch: (id: string) => {
    const def = researchDef(id);
    if (!def) return { ok: false, message: 'Projeto não encontrado.' };
    const s = get().save;
    const cur = s.research[id];
    if (!cur || cur.status !== 'active') return { ok: false, message: 'Este projeto não está ativo.' };
    const step = Math.max(5, Math.round(100 / Math.max(1, def.durationDays)));
    const next = Math.min(100, cur.progress + step);
    const done = next >= 100;
    set((state) => ({
      save: {
        ...state.save,
        research: { ...state.save.research, [id]: { status: done ? 'done' : 'active', progress: next } },
      },
    }));
    return { ok: true, message: done ? `${def.title} concluída! Efeito aplicado ao motor.` : `Progresso: ${next}%.` };
  },
  setScreen: (screen: ScreenId) => set({ screen }),
}));
