export interface RivalDriver {
  id: string;
  driver: string;
  team: string;
  points: number;
  wins: number;
}

export interface SponsorContract {
  name: string;
  type: string;
  value: string;
  tone: 'up' | 'down';
}

export const RIVAL_DRIVERS: RivalDriver[] = [
  { id: 'r1', driver: 'H. Berger', team: 'Arden Motorsport', points: 58, wins: 2 },
  { id: 'r2', driver: 'R. Voss', team: 'Vega Racing', points: 40, wins: 1 },
  { id: 'r3', driver: 'M. Haller', team: 'Nord GP', points: 31, wins: 0 },
  { id: 'r4', driver: 'T. Sato', team: 'Kite Engineering', points: 22, wins: 0 },
  { id: 'r5', driver: 'L. Duarte', team: 'Brava Works', points: 10, wins: 0 },
];

export const SPONSORS: SponsorContract[] = [
  { name: 'Petrobrás', type: 'Título', value: '$220.000', tone: 'up' },
  { name: 'Valeo Parts', type: 'Técnico', value: '$85.000', tone: 'up' },
  { name: 'Banco Atlas', type: 'Financeiro', value: '$60.000', tone: 'up' },
  { name: 'Telecom Rio', type: 'Mídia', value: '$40.000', tone: 'down' },
];

export function withPlayer(playerPoints: number, playerWins: number) {
  return [
    { id: 'player', driver: 'M. Leitner', team: 'Equipe do Jogador', points: playerPoints, wins: playerWins, isPlayer: true },
    ...RIVAL_DRIVERS.map((r) => ({ ...r, isPlayer: false })),
  ].sort((a, b) => b.points - a.points || b.wins - a.wins);
}

export function constructorStandings(drivers: ReturnType<typeof withPlayer>) {
  const map = new Map<string, number>();
  for (const d of drivers) map.set(d.team, (map.get(d.team) ?? 0) + d.points);
  return [...map.entries()].map(([team, points]) => ({ team, points })).sort((a, b) => b.points - a.points);
}
