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

/** Grid fictício da temporada (MVP). O jogador entra com os pontos reais do save; rivais ainda não simulam corridas. */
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

export function withPlayer(points: number, wins: number): DriverStanding[] {
  return [
    ...RIVAL_DRIVERS,
    { id: 'player', driver: DRIVER_NAME, team: TEAM_NAME, teamId: 'player', points, wins, isPlayer: true },
  ].sort((a, b) => b.points - a.points || b.wins - a.wins);
}

export interface ConstructorStanding {
  team: string;
  points: number;
  tone: 'red' | 'brass' | 'navy' | 'gray';
}

const TEAM_TONE: Record<string, ConstructorStanding['tone']> = {
  'Halcyon Racing': 'red',
  Meridian: 'brass',
  Orion: 'navy',
  Mistral: 'gray',
  Ardent: 'gray',
  Vector: 'gray',
};

export function constructorStandings(drivers: DriverStanding[]): ConstructorStanding[] {
  const totals = new Map<string, number>();
  for (const driver of drivers) totals.set(driver.team, (totals.get(driver.team) ?? 0) + driver.points);
  return [...totals.entries()]
    .map(([team, points]) => ({ team, points, tone: TEAM_TONE[team] ?? 'gray' }))
    .sort((a, b) => b.points - a.points);
}

export const SPONSORS = [
  { name: 'PetrolMax', type: 'Título', value: '+$ 150.000', tone: 'up' as const },
  { name: 'Apex Lubricants', type: 'Técnico', value: '+$ 45.000', tone: 'up' as const },
  { name: 'Brass Instruments', type: 'Fornecedor', value: '+$ 22.000', tone: 'up' as const },
  { name: 'Seguro da equipe', type: 'Operacional', value: '-$ 18.000', tone: 'down' as const },
];
