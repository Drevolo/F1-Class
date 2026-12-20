import {rivals} from '@/game/data/field';
import type { StandingEntry } from '@/game/types/season';
export interface RivalDriver {
  id: string;
  driver: string;
  team: string;
  points: number;
  wins: number;
}

export const RIVAL_DRIVERS:RivalDriver[]=rivals.map(({id,driver,team})=>({id,driver,team,points:0,wins:0}));

export function withPlayer(playerPoints: number, playerWins: number, standings: StandingEntry[],identity:import('@/game/state/save').Identity) {
  return [
    { id: 'player', driver: identity.drivers[0], team: identity.name, points: playerPoints, wins: playerWins, isPlayer: true },
    {id:'second',driver:identity.drivers[1],team:identity.name,points:standings.find(s=>s.teamId==='second')?.points??0,wins:standings.find(s=>s.teamId==='second')?.wins??0,isPlayer:true},
    ...standings.filter(r=>r.teamId.startsWith('former/')).map(r=>({id:r.teamId,driver:r.name,team:identity.name,points:r.points,wins:r.wins,isPlayer:true})),
    ...RIVAL_DRIVERS.map((r) => ({
      ...r, points:standings.find(st=>st.teamId===r.id)?.points ?? 0,
      wins:standings.find(st=>st.teamId===r.id)?.wins ?? 0, isPlayer: false
    })),
  ].filter(d=>!d.driver.startsWith("Vaga ")).sort((a, b) => b.points - a.points || b.wins - a.wins);
}

export function constructorStandings(drivers: ReturnType<typeof withPlayer>) {
  const map = new Map<string, number>();
  for (const d of drivers) map.set(d.isPlayer?'player':d.team, (map.get(d.isPlayer?'player':d.team) ?? 0) + d.points);
  return [...map.entries()].map(([key,points])=>({team:drivers.find(d=>(d.isPlayer?'player':d.team)===key)!.team,points})).sort((a, b) => b.points - a.points);
}
