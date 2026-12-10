import type { EngineConfig, PartInstance, SeasonState, TeamEconomy } from '@/game/types';

export const SAVE_SCHEMA_VERSION = 1;

export interface SaveGame {
  schemaVersion: number;
  seed: number;
  createdAt: string;
  team: TeamEconomy;
  season: SeasonState;
  engine: EngineConfig;
  inventory: PartInstance[];
}

export function serialize(save: SaveGame): string {
  return JSON.stringify(save);
}

export function deserialize(raw: string): SaveGame {
  const parsed: unknown = JSON.parse(raw);
  return migrate(parsed);
}

export function migrate(save: unknown): SaveGame {
  if (!save || typeof save !== 'object') {
    throw new Error('Save inválido: formato desconhecido.');
  }
  const record = save as Record<string, unknown>;
  const version = record.schemaVersion;
  if (version === SAVE_SCHEMA_VERSION) {
    return validateSave(record);
  }
  if (version === undefined) {
    throw new Error('Save inválido: schemaVersion ausente.');
  }
  throw new Error(`Save incompatível: schemaVersion ${String(version)} não suportado.`);
}

function validateSave(record: Record<string, unknown>): SaveGame {
  if (typeof record.seed !== 'number') throw new Error('Save inválido: seed ausente.');
  if (typeof record.createdAt !== 'string') throw new Error('Save inválido: createdAt ausente.');
  if (!record.engine || typeof record.engine !== 'object') {
    throw new Error('Save inválido: engine ausente.');
  }
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    seed: record.seed,
    createdAt: record.createdAt,
    team: record.team as TeamEconomy,
    season: record.season as SeasonState,
    engine: record.engine as EngineConfig,
    inventory: Array.isArray(record.inventory) ? (record.inventory as PartInstance[]) : [],
  };
}

export function createDefaultSave(seed: number): SaveGame {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    seed,
    createdAt: '1970-01-01T00:00:00.000Z',
    team: { teamId: 'player', cash: 500000, sponsorsIncome: 0, salaries: 0, partsCost: 0, prizeMoney: 0 },
    season: { year: 1967, round: 1, calendar: [] },
    engine: { parts: {}, afr: 12.8, advanceDeg: 28, boostTarget: 0, redlineRpm: 7000 },
    inventory: [],
  };
}
