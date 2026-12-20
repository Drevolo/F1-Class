import {createRng,randInt} from '../sim/rng';
import type {SaveGame} from './save';
export const vacant=['Vaga 01','Vaga 02'];
export const styles=['Agressivo','Econômico','Técnico','Regular'];
export const benefits=['Mais rápido, gasta mais pneus','Preserva os pneus em corridas longas','Ganha tempo em pistas exigentes','Ritmo estável e baixo desgaste'];
export type Driver={name:string;kg:number;style:number;skill:number;morale:number;fee:number;wins:number;starts:number;
 history:{team:string;wins:number;starts:number;morale:number;style:number}[]};
export function market(seed:number,legacy:string[]=[]):Driver[]{
 const rng=createRng(seed+482),pick=(a:number,b:number)=>randInt(rng,a,b);
 const names=['Caio Rocha','Inês Vidal','Ren Kato','Leo Conti','Nico Brandt','Eva Morel','Raul Costa','Lars Holm'];
 const offset=pick(0,3);
 return [...legacy,...names.filter(n=>!legacy.includes(n))].map((name,i)=>{
  const style=(i+offset)%4,skill=pick(74,96),morale=pick(61,93);
  const history=['Aurora GP','Orion','Scuderia Alba','Lotus Azul','Fjord','Montreal Sport'].filter((_,j)=>(j+i)%3===0).map((team,j)=>({
   team,starts:pick(10,35),wins:pick(0,Math.floor((skill-72)/4)),morale:j?morale:pick(38,95),style:j?style:pick(0,3)}));
  const wins=history.reduce((a,h)=>a+h.wins,0);
  return {name,kg:56+((i*7+offset*3)%26),style,skill,morale,fee:i%5===0?0:(skill-70)*1500+wins*1200,
   wins,starts:history.reduce((a,h)=>a+h.starts,0),history};
 });
}
export function lineup(s:SaveGame){return s.roster.filter(d=>s.identity.drivers.includes(d.name)).length===2}
export function contract(s:SaveGame,index:number,name:string):SaveGame{
 const d=s.roster.find(p=>p.name===name);
 if(!d||s.session||![0,1].includes(index)||s.identity.drivers.includes(name)||d.fee>s.team.cash)return s;
 const drivers:[string,string]=[...s.identity.drivers];
 const previous=drivers[index],seat=index?'second':'player';
 drivers[index]=name;
 const standings=s.season.standings.map(r=>r.teamId===seat?{...r,teamId:'former/'+previous,name:previous}:
  r.teamId==='former/'+name?{...r,teamId:seat,name}:r);
 return {...s,identity:{...s.identity,drivers},season:{...s.season,standings},
 team:{...s.team,cash:s.team.cash-d.fee,salaries:s.team.salaries+d.fee}};
}
export function finishDriver(d:Driver,team:string,position:number){
 const win=Number(position===1);
 const morale=Math.min(100,Math.max(20,d.morale+(position===0?-8:position<=3?6:position<=5?2:-3)));
 const history=d.history.slice();
 const last=history.at(-1);
 const row=last?.team===team?history.pop()!: {team,starts:0,wins:0};
 history.push({...row,starts:row.starts+1,wins:row.wins+win,morale,style:d.style});
 return {...d,morale,history,wins:d.wins+win,starts:d.starts+1};
}
