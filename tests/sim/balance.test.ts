import {describe,expect,it} from 'vitest';
import {servicePrice,prizeFor} from '@/game/sim/economy';
import {field} from '@/game/data/field';
import {getDynoCurve} from '@/game/sim/dyno';
import {getEffectiveInstalledSpecs,createDefaultEngine,createDefaultStructure,createPartInstance} from '@/game/state/engine';
import {getHandling} from '@/game/sim/handling';
import {applyWear} from '@/game/sim/damage';
import {powerOverstress,tractionCapacity} from '@/game/sim/stress';
import {getPartById} from '@/game/data/parts';
import {runRace} from '@/game/sim/race';
import {STRUCTURE_SLOTS} from '@/game/types';
import {TRACKS} from '@/game/data/tracks';
import rules from '@/game/data/rules.json';

const catalog = (engine:ReturnType<typeof createDefaultEngine>,structure:ReturnType<typeof createDefaultStructure>) =>
  [...Object.values(engine.parts),...STRUCTURE_SLOTS.map(s=>structure.parts[s])]
    .reduce((sum,p)=>sum+(getPartById(p.specId)?.cost??0),0);

function wearAll(engine:ReturnType<typeof createDefaultEngine>,structure:ReturnType<typeof createDefaultStructure>,damage:number){
 for(const p of Object.values(engine.parts))p.damage=damage;
 for(const s of STRUCTURE_SLOTS)structure.parts[s].damage=damage;
 return {engine,structure};
}

function buildEngine(power:'600'|'1000'){
 const e=createDefaultEngine();
 const ids=power==='600'
  ?{head:'head-v6t-race',pistons:'pistons-forged',intake:'intake-race-t',turbo:'turbo-twin',exhaust:'exhaust-race',ecu:'ecu-race',radiator:'radiator-race',gearbox:'gearbox-6'}
  :{head:'head-v6t-race',pistons:'pistons-race',crankshaft:'crank-billet',intake:'intake-race-t',turbo:'turbo-quali',exhaust:'exhaust-race',ecu:'ecu-race',radiator:'radiator-race',oilPump:'oil-dry',gearbox:'gearbox-6'};
 for(const [slot,id] of Object.entries(ids))e.parts[slot]=createPartInstance(id);
 e.boostTarget=power==='600'?2.8:4;
 e.redlineRpm=power==='600'?11000:11500;
 e.afr=12.4;e.advanceDeg=26;
 return e;
}

function buildStructure(kit:'basic'|'top'){
 const s=createDefaultStructure();
 if(kit==='top'){
  s.parts.chassis=createPartInstance('chassis-honeycomb');
  s.parts.suspension=createPartInstance('susp-active');
  s.parts.brakes=createPartInstance('brakes-vent');
  s.parts.aero=createPartInstance('aero-active');
 }
 return s;
}

function raceTime(power:'600'|'1000',kit:'basic'|'top'){
 const engine=buildEngine(power),structure=buildStructure(kit);
 const specs=getEffectiveInstalledSpecs(engine,{});
 return runRace(engine,specs,rules,TRACKS[0],7,{start:'médio',stops:{},pace:{}},
  {handling:getHandling(structure,{}),structure});
}

describe('Equilíbrio de potência, estrutura e manutenção',()=>{
 it('premia os dois carros por classificação, sem pagar abandonos ou crescer sem limite',()=>{
   for(const year of [1985,1986,1987,1990]){
     expect(prizeFor(0,year)).toBe(0);
     expect(prizeFor(20,year)).toBeGreaterThan(0);
     for(let i=1;i<20;i++)expect(prizeFor(i,year)).toBeGreaterThan(prizeFor(i+1,year));
   }
   expect(prizeFor(8,1986)).toBeGreaterThan(prizeFor(8,1985));
   expect(prizeFor(1,1990)).toBe(prizeFor(1,1987));
 });

 it('inclui rivais agressivos na estreia e preserva estratégias diferentes',()=>{
   const entries=field(1,1,61);
   expect(entries.some(c=>c.strategy.pace[1]==='atacar'&&c.strategy.start==='macio')).toBe(true);
   expect(entries.some(c=>c.strategy.start==='médio')).toBe(true);
 });

 it('a revisão cresce proporcionalmente ao valor das peças instaladas',()=>{
  const stock=wearAll(createDefaultEngine(),createDefaultStructure(),.1);
  const expensiveEngine=createDefaultEngine();
  for(const [slot,id] of Object.entries({
   head:'head-v6t-race',pistons:'pistons-race',crankshaft:'crank-billet',intake:'intake-race-t',
   turbo:'turbo-quali',exhaust:'exhaust-race',ecu:'ecu-race',radiator:'radiator-race',oilPump:'oil-dry',gearbox:'gearbox-6'}))
   expensiveEngine.parts[slot]=createPartInstance(id);
  const expensiveStructure=buildStructure('top');
  const upgraded=wearAll(expensiveEngine,expensiveStructure,.1);
  const base=servicePrice(stock.engine,stock.structure);
  const top=servicePrice(upgraded.engine,upgraded.structure);
  expect(base).toBeGreaterThan(0);
  expect(top/base).toBeCloseTo(catalog(upgraded.engine,upgraded.structure)/catalog(stock.engine,stock.structure),1);
  expect(top).toBeGreaterThan(base*5);
 });

 it('potência acima do limite das peças multiplica o desgaste',()=>{
  const part=createPartInstance('pistons-cast');
  const spec=getPartById('pistons-cast')!;
  const input={part,spec,rpm:9000,boostBar:1,tempC:900,knockLevel:0,rules:rules.damage};
  const safe=applyWear({...input,overstress:0});
  const stressed=applyWear({...input,overstress:1});
  expect(stressed.delta).toBeGreaterThan(safe.delta*5);
  expect(powerOverstress(1000,spec)).toBeCloseTo(1000/420-1,2);
  const big=buildEngine('1000');
  expect(powerOverstress(getDynoCurve(big,getEffectiveInstalledSpecs(big,{}),rules).peakPowerCv,getPartById('brakes-iron'))).toBeGreaterThan(1);
  expect(tractionCapacity(buildStructure('basic'))).toBeLessThan(tractionCapacity(buildStructure('top')));
 });

 it('mil cavalos sem estrutura perdem tempo; com estrutura adequada vencem',()=>{
  const mediumBasic=raceTime('600','basic');
  const bigBasic=raceTime('1000','basic');
  const mediumTop=raceTime('600','top');
  const bigTop=raceTime('1000','top');
  expect(bigBasic.totalTimeSec).toBeGreaterThan(mediumBasic.totalTimeSec);
  expect(bigTop.totalTimeSec).toBeLessThan(mediumTop.totalTimeSec);
  expect(bigBasic.finalStructure!.parts.chassis.damage).toBeGreaterThan(bigTop.finalStructure!.parts.chassis.damage);
 });

 it('o grid acompanha a evolução do jogador já na quinta etapa',()=>{
  const power=(round:number)=>{
   const cars=field(7,round,60,1985);
   return cars.reduce((sum,c)=>sum+getDynoCurve(c.engine,getEffectiveInstalledSpecs(c.engine,c.research),rules).peakPowerCv,0)/cars.length;
  };
  const fifth=power(5),twelfth=power(12);
  expect(fifth).toBeGreaterThan(450);
  expect(fifth).toBeLessThan(600);
  expect(twelfth).toBeGreaterThan(fifth);
  expect(field(7,5,60,1985).every(c=>!!c.structure)).toBe(true);
 });
});
