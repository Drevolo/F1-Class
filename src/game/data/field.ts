import {trims} from '../sim/calibration';
import {getEngineProfile} from '../sim/engineProfile';
import type {ResearchProgress} from './research';
import {getEffectiveInstalledSpecs,adapt,createDefaultEngine,createPartInstance} from '../state/engine';
import type {Driver} from '../state/drivers';
import type {Strategy} from '../sim/race';
import {createRng} from '../sim/rng';
import type {StructureConfig} from '../types';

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
const development: [number,string[]][]=[
 [12,['crew','telemetria']],
 [16,['intercooler','friction','pressaoPneus']],
 [18,['rubber','gestaoPneus','combustao']],
 [20,['controleTracao','fuelMap','direcao']],
 [21,['ignicaoDigital','pitCrew2','exhaustTitanium']],
 [22,['suspensao','simulador','abs']],
 [24,['aeroMap','engenharia','carterSeco','valvulasTitanio']],
 [26,['fundoPlano','diferencialAtivo','crankBalance','wastegate']],
 [28,['clutchRace','gearbox7','injectors','bearings']],
];
export function field(seed:number,round:number,laps:number,year=1985){
 return rivals.map(({driver:name,block,squad,seat,id,team,color})=>{
  const rng=createRng(seed+901*squad+6161);
  const e=adapt(createDefaultEngine(),block);
  const engine={...e,parts:{...e.parts}};
  if(squad%3===0)engine.parts.radiator=createPartInstance('radiator-race');
  if(squad%3===1)engine.parts.exhaust=createPartInstance('exhaust-stock');
  if(engine.boostTarget)engine.boostTarget=Math.round(10*(engine.boostTarget+(block==='block-l4t'?.33:-.12)+.26*rng()))/10;
  engine.redlineRpm-=Math.floor(3*rng())*100;
  engine.advanceDeg+=Math.round(2*rng())-1;
  // Stagger packages across the grid. Development follows the calendar,
  // independent of the player's power, standings or current race strategy.
  // Freeze each team's package after three complete seasons.
  const age=Math.min(36,Math.max(0,year-1985)*12+round-1);
  // Manufacturers further down the grid need longer to roll out each package.
  const progress=Math.max(0,age-squad*(.32+Math.min(.72,Math.max(0,age-4)*.09)));
  // Early packages arrive quickly, then major upgrades need several race weekends.
  const pace=squad<2 ? 1.05 : .68;
  const laterPace=.70-Math.max(0,squad-2)*.055;
  const stage=Math.min(30,Math.floor(3.1*Math.min(3.7,progress)
    +pace*Math.max(0,Math.min(8,progress-4))+laterPace*Math.max(0,progress-12)));
  const research:Record<string,ResearchProgress>={};
  const structure:StructureConfig={parts:{
   chassis:createPartInstance(stage>=20?'chassis-honeycomb':stage>=13?'chassis-carbon':stage>=6?'chassis-aluminium':'chassis-tub-steel'),
   suspension:createPartInstance(stage>=18?'susp-active':stage>=11?'susp-pushrod':stage>=5?'susp-torsion':'susp-steel'),
   brakes:createPartInstance(stage>=15?'brakes-vent':stage>=7?'brakes-carbon':'brakes-iron'),
   aero:createPartInstance(stage>=17?'aero-active':stage>=10?'aero-diffuser':stage>=4?'aero-downforce':'aero-basic'),
  }};
  const upgrade=(slot:string,id:string)=>{engine.parts[slot]=createPartInstance(id)};
  const na=block==='block-v8na';
  if(stage>=2) upgrade('ecu','ecu-race');
  if(stage>=4) upgrade('intake',na?'intake-na-ram':'intake-race-t');
  if(stage>=5 && !na) upgrade('turbo','turbo-single');
  if(stage>=6) upgrade('pistons','pistons-forged');
  if(stage>=9) upgrade('exhaust','exhaust-race');
  if(stage>=6) upgrade('radiator','radiator-race');
  if(stage>=8) upgrade('head','head-'+block.slice(6)+'-race');
  if(stage>=10) upgrade('pistons','pistons-race');
  if(stage>=12 && !na) upgrade('turbo','turbo-twin');
  if(stage>=14) upgrade('gearbox','gearbox-6');
  if(stage>=16) upgrade('crankshaft','crank-light');
  if(stage>=18) upgrade('oilPump','oil-dry');
  if(stage>=21 && !na && squad<6) upgrade('turbo','turbo-quali');
  for(const [i,key] of ['fluxo','injecao','liga','escape','turbo','cool','pistao','virabrequim'].entries()){
    if(stage>=3+i*2)research[key]={status:'done',progress:100};
  }
  for(const [level,projects] of development){
    if(stage>=level)for(const key of projects)research[key]={status:'done',progress:100};
  }
  if(stage>=3){
    const specs=getEffectiveInstalledSpecs(engine,research);
    const {race,quali}=trims(getEngineProfile(engine,specs),specs);
    const fraction=Math.min(1,(stage-2)/18);
    for(const key of ['afr','advanceDeg','boostTarget','redlineRpm'] as const){
      const step=key==='redlineRpm'?100:key==='advanceDeg'?1:.1;
      engine[key]=Number((Math.round((race[key]+fraction*(quali[key]-race[key]))/step)*step).toFixed(1));
    }
  }
  const talent=createRng(seed+3581*squad+413*seat);
  const driver:Driver={name,style:Math.floor(talent()*4),kg:59+Math.floor(21*talent()),skill:76+Math.floor(talent()*19),morale:61+Math.floor(32*talent()),wins:0,starts:0,fee:0,history:[]};
  driver.skill=Math.min(98,driver.skill+Math.floor(stage/3));
  const form=createRng(seed+round*673+squad*233+seat*101);
  // Weekend form and alternative tyre strategies keep equal cars competitive.
  driver.morale=Math.min(100,Math.max(40,driver.morale+Math.round(36*form()-18)));
  for(const part of Object.values(engine.parts))part.damage=form()*.025;
  const two=laps>55&&(seat+squad)%3===0;
  const split=Math.min(34,Math.floor(laps*(.39+form()*.18)));
  const strategy:Strategy={start:two?'macio':'médio',pace:{},stops:{}};
  const attack=seat===0 && ((stage<5 && squad%2===1) || (stage>=8 && squad<2) || stage>=20);
  if(attack || stage>=24){
    strategy.start='macio';
    strategy.pace={1:'atacar'};
    if(seat===1){
      strategy.stops={[Math.round(laps*.49)+1]:laps<=65?'macio':'médio'};
    }else{
      strategy.stops=laps>55?{[Math.round(laps*.28)]:'médio',[Math.round(laps*.72)]:'macio'}:
        {[Math.round(laps*.38)]:'médio'};
    }
  }else if(stage>=5){
    const stint=4+Math.floor(stage*.45);
    strategy.pace={1:'atacar',[stint]:'normal',[laps-stint+1]:'atacar'};
    if(two){
      strategy.stops={[Math.round(laps*.29)]: 'médio',[Math.round(laps*.71)]: 'macio'};
    }else{
      strategy.stops={[Math.round(laps*.42)]: 'duro'};
    }
  }else{
    if(two){
      strategy.stops[17+Math.floor(form()*4)]='médio';
      strategy.stops[Math.floor(laps*.66)+seat]='médio';
    }else strategy.stops[split]='duro';
    if(form()>.5){strategy.pace[1]='atacar';strategy.pace[4]='normal'}
    strategy.pace[laps-3]='atacar';
  }
  return {id,team,color,driver,engine,structure,strategy,research};
 });
}
