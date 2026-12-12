import type { EngineConfig, PartInstance, SeasonState, TeamEconomy } from '@/game/types';
import { createDefaultEngine } from './engine';
import { createDefaultCalendar } from './calendar';

export const SAVE_SCHEMA_VERSION = 4;

export interface ResearchSaveProgress {
  status: 'active' | 'done';
  progress: number;
}

export interface SaveGame {
  schemaVersion: number;
  seed: number;
  createdAt: string;
  team: TeamEconomy;
  season: SeasonState;
  engine: EngineConfig;
  inventory: PartInstance[];
  purchaseCount: number;
  research: Record<string, ResearchSaveProgress>;
}

export function serialize(save: SaveGame): string {
  return JSON.stringify(save);
}

export function deserialize(raw: string): SaveGame {
  const parsed: unknown = JSON.parse(raw);
  return migrate(parsed);
}

export function migrate(save: unknown): SaveGame {
  if (!save || typeof save !== 'object') throw new Error('Save inválido: formato desconhecido.');
  const record = save as Record<string, unknown>;
  const version = record.schemaVersion;
  if (version === 1) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, purchaseCount: 0, season: defaultSeason(), research: defaultResearch() });
  }
  if (version === 2) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, season: defaultSeason(record.season as SeasonState | undefined), research: defaultResearch() });
  }
  if (version === 3) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, research: defaultResearch() });
  }
  if (version === SAVE_SCHEMA_VERSION) return validateSave(record);
  if (version === undefined) throw new Error('Save inválido: schemaVersion ausente.');
  throw new Error(`Save incompatível: schemaVersion ${String(version)} não suportado.`);
}

function defaultSeason(prev?: SeasonState): SeasonState {
  return {
    year: prev?.year ?? 1985,
    round: prev?.round ?? 1,
    calendar: createDefaultCalendar(),
    history: [],
    standings: [{ teamId: 'player', name: 'Equipe do Jogador', points: 0, wins: 0 }],
  };
}

export function defaultResearch(): Record<string, ResearchSaveProgress> {
  return {
    liga: { status: 'active', progress: 74 },
    injecao: { status: 'done', progress: 100 },
    fluxo: { status: 'done', progress: 100 },
  };
}

function validateSave(record: Record<string, unknown>): SaveGame {
  if (typeof record.seed !== 'number') throw new Error('Save inválido: seed ausente.');
  if (typeof record.createdAt !== 'string') throw new Error('Save inválido: createdAt ausente.');
  if (!record.engine || typeof record.engine !== 'object') throw new Error('Save inválido: engine ausente.');
  const team = (record.team as TeamEconomy | undefined) ?? {
    teamId: 'player', cash: 500000, sponsorsIncome: 0, salaries: 0, partsCost: 0, prizeMoney: 0,
  };
  const season = (record.season as SeasonState | undefined) ?? defaultSeason();
  if (!Array.isArray(season.calendar) || season.calendar.length === 0) season.calendar = createDefaultCalendar();
  if (!Array.isArray(season.history)) season.history = [];
  if (!Array.isArray(season.standings) || season.standings.length === 0) {
    season.standings = [{ teamId: 'player', name: 'Equipe do Jogador', points: 0, wins: 0 }];
  }
  const research = sanitizeResearch(record.research);
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    seed: record.seed,
    createdAt: record.createdAt,
    team,
    season,
    engine: record.engine as EngineConfig,
    inventory: Array.isArray(record.inventory) ? (record.inventory as PartInstance[]) : [],
    purchaseCount: typeof record.purchaseCount === 'number' ? record.purchaseCount : 0,
    research,
  };
}

function sanitizeResearch(value: unknown): Record<string, ResearchSaveProgress> {
  if (!value || typeof value !== 'object') return defaultResearch();
  const src = value as Record<string, unknown>;
  const out: Record<string, ResearchSaveProgress> = {};
  for (const [id, raw] of Object.entries(src)) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const status = r.status === 'done' ? 'done' : r.status === 'active' ? 'active' : null;
    const progress = typeof r.progress === 'number' ? Math.max(0, Math.min(100, r.progress)) : null;
    if (status && progress !== null) out[id] = { status, progress: status === 'done' ? 100 : progress };
  }
  return Object.keys(out).length > 0 ? out : defaultResearch();
}

export function createDefaultSave(seed: number): SaveGame {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    seed,
    createdAt: '1970-01-01T00:00:00.000Z',
    team: { teamId: 'player', cash: 500000, sponsorsIncome: 0, salaries: 0, partsCost: 0, prizeMoney: 0 },
    season: defaultSeason(),
    engine: createDefaultEngine(),
    inventory: [],
    purchaseCount: 0,
    research: defaultResearch(),
  };
}
