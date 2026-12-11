import { DRIVER_NAME, TEAM_NAME } from './presentation';

export interface DriverStanding {
  id: string;
  driver: string;
  team: string;
  teamId: string;
  points: number;
  wins: number;
  isPlayer?: boolean;
}

/** Grid fictício da temporada. O jogador entra com os pontos reais do save. */
export const RIVAL_DRIVERS: DriverStanding[] = [
  { id: 'varga', driver: 'Marek Varga', team: 'Meridian', teamId: 'meridian', points: 41, wins: 2 },
  { id: 'sato', driver: 'Jun Sato', team: 'Orion', teamId: 'orion', points: 36, wins: 1 },
  { id: 'ferran', driver: 'Elio Ferran', team: 'Mistral', teamId: 'mistral', points: 30, wins: 1 },
  { id: 'duarte', driver: 'Rafael Duarte', team: 'Ardent', teamId: 'ardent', points: 24, wins: 0 },
  { id: 'mercer', driver: 'Clive Mercer', team: 'Vector', teamId: 'vector', points: 19, wins: 0 },
  { id: 'riedel', driver: 'Tomas Riedel', team: 'Meridian', teamId: 'meridian', points: 12, wins: 0 },
  { id: 'tanaka', driver: 'Aiko Tanaka', team: 'Orion', teamId: 'orion', points: 9, wins: 0 },
  { id: 'moretti', driver: 'Luca Moretti', team: 'Mistral', teamId: 'mistral', points: 6, wins: 0 },
  { id: 'harper', driver: 'Ian Harper', team: 'Vector', teamId: 'vector', points: 3, wins: 0 },
];

export const PLAYER_DRIVER: DriverStanding = {
  id: 'player',
  driver: DRIVER_NAME,
  team: TEAM_NAME,
  teamId: 'player',
  points: 0,
  wins: 0,
  isPlayer: true,
};

export function withPlayer(points: number, wins: number): DriverStanding[] {
  return [{ ...PLAYER_DRIVER, points, wins }, ...RIVAL_DRIVERS].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || a.driver.localeCompare(b.driver),
  );
}

export interface ConstructorStanding {
  teamId: string;
  team: string;
  points: number;
  wins: number;
}

export function constructorsFrom(drivers: DriverStanding[]): ConstructorStanding[] {
  const map = new Map<string, ConstructorStanding>();
  for (const d of drivers) {
    const current = map.get(d.teamId) ?? { teamId: d.teamId, team: d.team, points: 0, wins: 0 };
    current.points += d.points;
    current.wins += d.wins;
    map.set(d.teamId, current);
  }
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.team.localeCompare(b.team));
}

export const SPONSORS = [
  { name: 'Vittoria Oil', role: 'Combustível', value: 8000, status: 'ATIVO' },
  { name: 'Rossi Friction', role: 'Freios', value: 5000, status: 'ATIVO' },
];
