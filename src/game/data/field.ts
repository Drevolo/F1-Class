import {adapt,createDefaultEngine,createPartInstance} from '../state/engine';
import type {Driver} from '../state/drivers';
import type {Strategy} from '../sim/race';
import {createRng} from '../sim/rng';

const constructors=[
 ['Arden Motorsport','H. Berger','P. Wild','v6t','#2880d7'],
 ['Vega Racing','R. Voss','L. Blanc','v8na','#f85f34'],
 ['Nord GP','M. Haller','B. Stern','l4t','#49cac6'],
 ['Kite Engineering','T. Sato','A. Tanaka','v6t','#b791ed'],
 ['Brava Works','L. Duarte','G. Silva','v8na','#f6cb27'],
 ['Corso Italia','G. Costa','D. Bardi','l4t','#ad2647'],
 ['Emerald','M. Flynn','C. Reid','v8na','#24904f'],
 ['Atlas Sport','A. Vega','E. Moreno','v6t','#fd94bb'],
 ['Delta Corse','F. Keller','S. Lewis','l4t','#6d79cc']
];
export const rivals=constructors.flatMap(([team,a,b,block,color],i)=>[a,b].map((driver,j)=>({
 id:'r'+(j?i+10:i+1),driver,team,color,block:'block-'+block,squad:i,seat:j
})));
export function field(seed:number,round:number,laps:number){
 return rivals.map(({driver:name,block,squad,seat,id,team,color})=>{
  const rng=createRng(seed+901*squad+6161);
  const e=adapt(createDefaultEngine(),block);
  const engine={...e,parts:{...e.parts}};
  if(squad%3===0)engine.parts.radiator=createPartInstance('radiator-race');
  if(squad%3===1)engine.parts.exhaust=createPartInstance('exhaust-stock');
  if(engine.boostTarget)engine.boostTarget=Math.round(10*(engine.boostTarget+(block==='block-l4t'?.33:-.12)+.26*rng()))/10;
  engine.redlineRpm-=Math.floor(3*rng())*100;
  engine.advanceDeg+=Math.round(2*rng())-1;
  const talent=createRng(seed+3581*squad+413*seat);
  const driver:Driver={name,style:Math.floor(talent()*4),kg:59+Math.floor(21*talent()),skill:76+Math.floor(talent()*19),morale:61+Math.floor(32*talent()),wins:0,starts:0,fee:0,history:[]};
  const form=createRng(seed+round*673+squad*233+seat*101);
  for(const part of Object.values(engine.parts))part.damage=form()*.025;
  const two=laps>55&&(seat+squad)%3===0;
  const split=Math.min(34,Math.floor(laps*(.39+form()*.18)));
  const strategy:Strategy={start:two?'macio':'médio',pace:{},stops:{}};
  if(two){
   strategy.stops[17+Math.floor(form()*4)]='médio';
   strategy.stops[Math.floor(laps*.66)+seat]='médio';
  }else strategy.stops[split]='duro';
  if(form()>.5){strategy.pace[1]='atacar';strategy.pace[4]='normal'}
  strategy.pace[laps-3]='atacar';
  return {id,team,color,driver,engine,strategy};
 });
}
