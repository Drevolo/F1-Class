import type { EngineConfig, PartInstance, SeasonState, TeamEconomy } from '@/game/types';
import { createDefaultEngine } from './engine';
import { createDefaultCalendar } from './calendar';

export const SAVE_SCHEMA_VERSION = 3;

export interface SaveGame {
  schemaVersion: number;
  seed: number;
  createdAt: string;
  team: TeamEconomy;
  season: SeasonState;
  engine: EngineConfig;
  inventory: PartInstance[];
  purchaseCount: number;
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
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, purchaseCount: 0, season: defaultSeason() });
  }
  if (version === 2) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, season: defaultSeason(record.season as SeasonState | undefined) });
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
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    seed: record.seed,
    createdAt: record.createdAt,
    team,
    season,
    engine: record.engine as EngineConfig,
    inventory: Array.isArray(record.inventory) ? (record.inventory as PartInstance[]) : [],
    purchaseCount: typeof record.purchaseCount === 'number' ? record.purchaseCount : 0,
  };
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
  };
}
