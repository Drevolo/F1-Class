import {ms,board,qualify,live,pitAt,type Crossing} from './timing';
import {createRng} from './rng';
import {finishDriver,lineup} from '../state/drivers';
import {field,rivals} from '../data/field';
import {getDynoCurve} from './dyno';
import {getEngineProfile} from './engineProfile';
import {runRace,type Strategy} from './race';
import {getEffectiveInstalledSpecs} from '../state/engine';
import {getTrackById} from '../data/tracks';
import type {SaveGame} from '../state/save';
import {STRUCTURE_SLOTS} from '../types';
import rules from '../data/rules.json';
import {CHAMPION_PRIZE,payment,playerWins,payrollBreakdown,prizes} from './economy';
import {withPlayer} from '@/app/championship';
import {raceDay} from '../data/development';
import {getHandling} from './handling';

export const plan=(start:Strategy['start']='médio'):Strategy=>({start,stops:{},pace:{}});
const points=[9,6,4,3,2,1,0];
export const ids=['player','second'];
export function simulateTeam(s:SaveGame,a:Strategy,b:Strategy){
 const {season,research}=s;
 const track=getTrackById(season.calendar[season.round-1].trackId)!;
 const seed=s.seed+track.laps+season.round;
 const handling=getHandling(s.structure,research);
 const fieldCars=[...[s.engine,s.secondEngine].map((engine,i)=>({
   id:ids[i],engine,research,handling,structure:s.structure,driver:s.roster.find(d=>d.name===s.identity.drivers[i]),
   team:s.identity.name,color:s.identity.color,strategy:i?b:a
 })),...field(s.seed,season.round,track.laps,season.year).map(f=>{
  const h=getHandling(f.structure,f.research);
  return {...f,handling:{...h,gripPct:h.gripPct*.6,wearPct:h.wearPct*.6,stabilityPct:h.stabilityPct*.6,pitSeconds:f.pit,tyreLife:f.life}};
 })];
 const configs=fieldCars.map(f=>{
   const specs=getEffectiveInstalledSpecs(f.engine,f.research);
   const profile=getEngineProfile(f.engine,specs);
   const curve=getDynoCurve(f.engine,specs,rules);
   return {...f,specs,profile,power:curve.peakPowerCv,options:{driver:f.driver,handling:f.handling,structure:'structure' in f?f.structure:undefined}};
 });
 const simulate=(i:number,laps:number)=>{
   const c=configs[i];
   return runRace(c.engine,c.specs,rules,{...track,laps},seed+i*519,c.strategy,c.options);
 };
 const runners=configs.map((_,i)=>simulate(i,track.laps));
 const cars=runners.slice(0,2);
 const q=qualify(runners.map((c,i)=>({id:configs[i].id,base:c.qualifyingTime})),seed);
 const starting=board(q.entries,q.duration);
 const entries=starting.map(row=>q.entries.find(e=>e.id===row.id)!);
 const delay=(id:string)=>entries.findIndex(e=>e.id===id)*.24;

 const append=(times:Crossing[],lapTime:number,pit:number,queue:number,tyre:string)=>{
  const prev=times.at(-1);
  times.push({time:ms((prev?.time??0)+lapTime),lapTime:ms(lapTime),pit,queue,tyre,stops:(prev?.stops??0)+Number(pit>0)});
 };
 const lines=configs.map(c=>entries.find(e=>e.id===c.id)!);
 const offsets=configs.map(c=>delay(c.id));
 runners.forEach((c,i)=>{
   c.gridPosition=entries.indexOf(lines[i])+1;c.qualifyingTime=starting[c.gridPosition-1].best;
   lines[i].failed=c.failed;lines[i].stall=pitAt+.021+.013*Math.floor(i/2);
 });
 // Compute arrival and release times at the single shared service bay.
 const jobs:{i:number;l:number;at:number;service:number}[]=[];
 for(const [i,c] of runners.entries()){
  const random=createRng(seed+43+i);
  let t=0;
  c.snapshots.forEach((v,l)=>{
   const fuel=(1-(l+1)/track.laps)*.74;
   const variation=(random()-.5)*.58;

   v.lapTimeSec=ms(v.lapTimeSec+(l===0?offsets[i]:0)+fuel+variation);
   if(v.pitSeconds)jobs.push({i,l,at:t+(l===0?offsets[i]:0)+(v.lapTimeSec-v.pitSeconds-(l===0?offsets[i]:0))*lines[i].stall!+v.pitSeconds*.58*(lines[i].stall!-pitAt)/.16,service:v.pitSeconds*.42});
   t+=v.lapTimeSec;
  });
 }
 const waits=runners.map(()=>0),clear=runners.map(()=>0);
 while(jobs.length){
  jobs.sort((a,b)=>(a.at+waits[a.i])-(b.at+waits[b.i]));
  const job=jobs.shift()!,arrival=job.at+waits[job.i];
  const garage=Math.floor(job.i/2);
  const wait=ms(Math.max(0,clear[garage]-arrival));
  clear[garage]=arrival+wait+job.service;waits[job.i]+=wait;
  const v=runners[job.i].snapshots[job.l];
  v.queue=wait;v.pitSeconds=ms(v.pitSeconds+wait);v.lapTimeSec=ms(v.lapTimeSec+wait);
 }
 for(const [i,c] of runners.entries()){
  c.snapshots.forEach(v=>{
   append(lines[i].times,v.lapTimeSec,v.pitSeconds,v.queue??0,v.tyre);
   if(v.lap===1)lines[i].times[0].delay=offsets[i];
   v.totalTimeSec=lines[i].times.at(-1)!.time;
  });
  c.totalTimeSec=lines[i].times.at(-1)!.time;
 }
 // Every runner takes the flag on the first crossing after the winner.
 const flag=Math.min(...entries.filter(e=>!e.failed).map(e=>e.times.at(-1)!.time));
 for(const e of entries){
   const at=e.times.findIndex(v=>v.time>=flag);
   if(at<0||at===e.times.length-1)continue;
   e.times.length=at+1;e.failed=false;
   const i=lines.indexOf(e);
   const shortened=simulate(i,at+1);
   const c=runners[i];c.finalParts=shortened.finalParts;c.completedLaps=at+1;
   c.failed=false;c.failureReport=undefined;c.snapshots.length=at+1;c.totalTimeSec=e.times[at].time;c.finalStructure=shortened.finalStructure;
 }
 const laps=Math.max(...cars.map(c=>c.completedLaps));
 const finish=Math.max(...entries.map(e=>e.times.at(-1)!.time));
 const classification=live(entries,finish).filter(t=>!t.out);
 const rows=Array.from({length:track.laps},(_,l)=>entries.filter(e=>e.times[l]&&(!e.failed||e.times.length>l+1))
   .map(e=>({id:e.id,time:e.times[l].time})).sort((a,b)=>a.time-b.time));
 runners.forEach((c,i)=>{
  c.snapshots.forEach((v,l)=>v.position=1+rows[l].findIndex(e=>e.id===configs[i].id));
  c.position=classification.findIndex(t=>t.id===configs[i].id)+1;
  c.snapshots.at(-1)!.position=c.position;
 });
 return {cars,runners,configs,laps,rows,classification,entries,finish,qualifying:q,starting};
}

export function settle(s:SaveGame):SaveGame|null{
 const {season,team,session}=s;
 const entry=season.calendar[season.round-1];
 if(session?.phase==="qualifying"||session?.phase==="grid"||!lineup(s)||!entry||entry.completed||!session||s.day!==raceDay(season.round))return null;
 const {cars,laps,classification,finish}=simulateTeam(s,session.strategy,session.second??plan('duro'));
 if(session.lap<laps||(session.phase==="race"&&(session.clock??0)<finish))return null;
 const order=classification;
 const standings=[...rivals.map(r=>r.id),...ids].map(teamId=>{
   const prev=season.standings.find(st=>st.teamId===teamId);
   const rank=order.findIndex(o=>o.id===teamId);
   return {teamId,name:prev?.name??teamId,points:(prev?.points??0)+(points[rank]??0),wins:(prev?.wins??0)+Number(rank===0)};
 });
  standings.push(...season.standings.filter(st=>st.teamId.startsWith('former/')));
 const pair=cars.map((c,i)=>({driver:s.identity.drivers[i],number:s.identity.numbers[i],laps:c.completedLaps,grid:c.gridPosition,best:c.qualifyingTime,position:c.position,points:points[c.position-1]??0,failed:c.failed,stops:c.snapshots.filter(x=>x.pitSeconds).length,time:c.totalTimeSec}));
 const best=[...cars].sort((a,b)=>(a.position||99)-(b.position||99))[0];
 const lead=standings.find(st=>st.teamId==='player');
 const champion=season.round===season.calendar.length
   && withPlayer(lead?.points??0,lead?.wins??0,standings,s.identity)[0]?.isPlayer===true;
 const championBonus=champion?CHAMPION_PRIZE:0;
 const prize=cars.reduce((v,c)=>v+(prizes[c.position-1]??0),0)+championBonus;
 const funding=payment(team.sponsor,best.position,playerWins(standings));
 const payroll=payrollBreakdown(s).total;
 const expired=team.sponsorUntil===season.round;
 const expense=team.partsCost+(team.researchCost??0)+team.salaries+payroll-season.history.reduce((v,h)=>v+(h.expense??0),0);
 const record={...entry,position:best.position,points:pair[0].points+pair[1].points,prizeMoney:prize,championBonus,
   totalTimeSec:best.totalTimeSec,failed:best.failed,expense,income:prize+funding,pair,stops:pair[0].stops+pair[1].stops};
 const roster=s.roster.map(d=>{
    const i=s.identity.drivers.indexOf(d.name);
    return i<0?d:finishDriver(d,s.identity.name,pair[i].position);
   });
 const structure=s.structure?{parts:Object.fromEntries(STRUCTURE_SLOTS.map(slot=>{
  const start=s.structure.parts[slot];
  const delta=cars.reduce((sum,c)=>sum+Math.max(0,(c.finalStructure?.parts[slot].damage??start.damage)-start.damage),0);
  const laps=cars.reduce((sum,c)=>sum+Math.max(0,(c.finalStructure?.parts[slot].totalLaps??start.totalLaps)-start.totalLaps),0);
  return [slot,{...start,damage:Math.min(1.5,start.damage+delta),totalLaps:start.totalLaps+laps}];
 })) as typeof s.structure.parts}:s.structure;
 return {...s,roster,session:undefined,structure,engine:{...s.engine,parts:cars[0].finalParts},secondEngine:{...s.secondEngine,parts:cars[1].finalParts},
   team:{...team,...(expired?{sponsor:undefined,sponsorUntil:undefined}:{}),cash:team.cash+prize+funding-payroll,prizeMoney:team.prizeMoney+prize,salaries:team.salaries+payroll,sponsorsIncome:team.sponsorsIncome+funding},
   season:{...season,round:season.round+1,standings,calendar:season.calendar.map(c=>c===entry?{...c,completed:true}:c),history:[...season.history,record]}};
}
