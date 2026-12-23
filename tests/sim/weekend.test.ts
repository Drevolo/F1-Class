import {expect,it} from 'vitest';
import {createDefaultSave,deserialize,serialize} from '@/game/state/save';
import {contract} from '@/game/state/drivers';
import {plan,simulateTeam,settle} from '@/game/sim/teamRace';
import {board,live,pitReport,total,type Entry} from '@/game/sim/timing';
function ready(){
 const s=createDefaultSave(18);s.day=7;s.identity.numbers=[44,27];
 return contract(contract(s,0,s.roster[0].name),1,s.roster[1].name);
}
it('fixa o grid pela melhor das três voltas independentemente do pneu',()=>{
 const s=ready();
 const a=simulateTeam(s,plan('macio'),plan('duro')),b=simulateTeam(s,plan('duro'),plan('macio'));
 expect(a.starting).toEqual(b.starting);
 expect(a.entries).toHaveLength(20);
 expect(board(a.entries,0).every(t=>!t.count)).toBe(true);
 for(const [j,e] of a.entries.entries()){
  expect(e.attempts).toHaveLength(3);
  expect(a.starting[j].best).toBe(Math.min(...e.attempts.map(total)));
 }
 expect(a.cars[0].gridPosition).toBe(b.cars[0].gridPosition);
 expect(a.cars[0].totalTimeSec).not.toBe(b.cars[0].totalTimeSec);
});
it('restaura a sessão e impede registrar o GP durante o treino',()=>{
 const s=ready();s.session={lap:0,clock:86.4,phase:'qualifying',strategy:plan(),second:plan()};
 const copy=deserialize(serialize(s));
 expect(copy.session).toEqual(s.session);
 expect(copy.identity.numbers).toEqual([44,27]);expect(settle(copy)).toBeNull();
});
it('só para o carro chamado e simula boxes rivais e bandeirada',()=>{
 const s=ready(),a=plan();a.stops[3]='duro';
 const r=simulateTeam(s,a,plan());
 const log=pitReport(r.entries);
 expect(log.filter(x=>x.id==='player')).toHaveLength(1);
 expect(log.filter(x=>x.id==='second')).toHaveLength(0);
 expect(new Set(log.filter(x=>x.id.startsWith('r')).map(x=>x.id)).size).toBe(18);
 const entry=log.find(x=>x.id==='player')!;
 expect(live(r.entries,entry.start+1).filter(d=>d.inPit).map(d=>d.id)).toEqual(['player']);
 const flag=r.classification[0].prev.time;
 for(const e of r.entries.filter(e=>!e.failed)){
  expect(e.times.at(-1)!.time).toBeGreaterThanOrEqual(flag);
  expect(e.times.at(-2)!.time).toBeLessThan(flag);
 }
});
it('um líder perde posição durante a parada e mantém a perda no tempo total',()=>{
 function racer(id:string,lapTime:number,pit:number):Entry{
  return {id,start:0,failed:false,attempts:[],times:[{time:lapTime,lapTime,pit,queue:0,stops:pit?1:0,tyre:'médio'}]};
 }
 const entries=[racer('r1',108,20),racer('second',90,0)];
 expect(live(entries,67)[0].id).toBe('r1');
 expect(live(entries,75)[0].id).toBe('second');
 expect(live(entries,108)[0].id).toBe('second');
 expect(pitReport(entries)[0]).toMatchObject({before:1,after:2,pit:20});
});

it('calcula motor, desgaste e paradas para vinte pilotos e dez equipes',()=>{
 const s=ready(),r=simulateTeam(s,plan(),plan('duro'));
 expect(r.runners).toHaveLength(20);
 expect(new Set(r.configs.map(c=>c.team)).size).toBe(10);
 for(const [i,c] of r.configs.entries()){
   const competitor=r.runners[i];
   expect(competitor.finalParts.pistons.totalLaps).toBe(competitor.completedLaps);
   expect(competitor.snapshots[0].tempC).toBeGreaterThan(0);
   expect(c.power).toBeGreaterThan(240);
   expect(c.power).toBeLessThan(470);
   if(i%2)expect(r.configs[i-1].power).toBeCloseTo(c.power,4);
 }
 expect(pitReport(r.entries).some(stop=>stop.before<stop.after)).toBe(true);
});
it('mantém a liderança se a vantagem supera a perda no box',()=>{
 const entries:Entry[]=[110,122].map((time,i)=>({id:'r'+i,start:0,failed:false,attempts:[],times:[{time,lapTime:time,pit:i?0:20,queue:0,stops:i?0:1,tyre:'duro'}]}));
 const stop=pitReport(entries)[0];
 expect(stop).toMatchObject({before:1,after:1,pit:20});
 expect(stop.lane).toBeGreaterThan(stop.pit);
 expect(live(entries,110)[0].id).toBe('r0');
});
