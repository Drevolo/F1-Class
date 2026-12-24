import {describe,expect,it} from 'vitest';
import {servicePrice,nextRaceBudget,payrollBreakdown,payment} from '@/game/sim/economy';
import {getPartById} from '@/game/data/parts';
import {createDefaultSave} from '@/game/state/save';
import {simulateTeam,plan} from '@/game/sim/teamRace';
import {useAppStore} from '@/game/state/store';
import {STRUCTURE_SLOTS,type EngineConfig,type StructureConfig} from '@/game/types';

describe('Manutenção',()=>{
 it('cobra a estrutura uma vez e prevê o mesmo saldo nas duas ordens de revisão',()=>{
   for(const first of ['engine','secondEngine'] as const){
     const s=createDefaultSave(5);
     s.team.sponsor='Banco Atlas';
     s.engine.parts.block.damage=.13;
     s.secondEngine.parts.pistons.damage=.32;
     s.structure.parts.chassis.damage=.17;
     const {maintenance,afterService}=nextRaceBudget(s);
     const game=useAppStore.getState;
     useAppStore.setState({save:s});
     const second=first==='engine'?'secondEngine':'engine';
     expect(game().resetEngineWear(first)).toBe(true);
     const partial=game().save;
     expect(servicePrice(partial[second],partial.structure)).toBe(servicePrice(partial[second]));
     expect(game().resetEngineWear(second)).toBe(true);
     expect(s.team.cash-game().save.team.cash).toBe(maintenance);
     expect(afterService).toBe(game().save.team.cash+payment(s.team.sponsor,0)-payrollBreakdown(s).total);
     expect(nextRaceBudget(game().save).maintenance).toBe(0);
   }
 });

 it('cobra mão de obra, peças e estrutura, e encarece com hardware mais caro',()=>{
  const save=createDefaultSave(3);
  expect(servicePrice(save.engine,save.structure)).toBe(0);

  const wornEngine={...save.engine,parts:{...save.engine.parts,
   pistons:{...save.engine.parts.pistons,damage:0.1}}};
  const wornStructure={parts:Object.fromEntries(STRUCTURE_SLOTS.map(slot=>[slot,
   {...save.structure.parts[slot],damage:0.1}])) as typeof save.structure.parts};
  const stock=servicePrice(wornEngine,wornStructure);
  expect(stock).toBeGreaterThan(3000);
  expect(stock).toBeGreaterThan(servicePrice(wornEngine));
  expect(stock).toBeGreaterThan(sumCatalogWear(wornEngine,wornStructure));

  const upgradedStructure={parts:Object.fromEntries(STRUCTURE_SLOTS.map(slot=>[slot,
   {...save.structure.parts[slot],specId:slot==='chassis'?'chassis-honeycomb':
    slot==='suspension'?'susp-active':slot==='brakes'?'brakes-vent':'aero-active',damage:0.1}])) as typeof save.structure.parts};
  expect(servicePrice(wornEngine,upgradedStructure)).toBeGreaterThan(stock*2);
 });

 it('desgasta a estrutura na corrida e cobra a revisão completa',()=>{
  const game=useAppStore.getState;
  game().newGame(5);
  const save=game().save;
  const sim=simulateTeam(save,plan(),plan('duro'));
  for(const car of sim.cars){
   for(const slot of STRUCTURE_SLOTS)expect(car.finalStructure?.parts[slot].damage).toBeGreaterThan(0);
  }
  const engine={...save.engine,parts:sim.cars[0].finalParts};
  const structure={parts:Object.fromEntries(STRUCTURE_SLOTS.map(slot=>[slot,sim.cars[0].finalStructure!.parts[slot]])) as typeof save.structure.parts};
  const cost=servicePrice(engine,structure);
  const cash=save.team.cash;
  useAppStore.setState({save:{...save,engine,structure}});
  expect(game().resetEngineWear('engine')).toBe(true);
  expect(game().save.team.cash).toBe(cash-cost);
  expect(game().save.team.partsCost).toBe(save.team.partsCost+cost);
  for(const slot of STRUCTURE_SLOTS)expect(game().save.structure.parts[slot].damage).toBe(0);
  expect(Object.values(game().save.engine.parts).every(p=>p.damage===0)).toBe(true);
 });
});

function sumCatalogWear(engine:EngineConfig,structure:StructureConfig){
 return [...Object.values(engine.parts),...STRUCTURE_SLOTS.map(s=>structure.parts[s])]
  .reduce((sum,p)=>sum+(getPartById(p.specId)?.cost??0)*p.damage,0);
}
