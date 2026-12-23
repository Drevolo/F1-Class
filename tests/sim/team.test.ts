import {contract} from '@/game/state/drivers';
import {beforeEach,describe,it,expect} from 'vitest';
import {useAppStore} from '@/game/state/store';
import {plan,simulateTeam} from '@/game/sim/teamRace';
import {capacity,projects} from '@/game/data/development';

const game=useAppStore.getState;
describe('Gestão da dupla',()=>{
 beforeEach(()=>{game().newGame(1);const s=game().save;useAppStore.setState({save:contract(contract(s,0,s.roster[0].name),1,s.roster[5].name)})});
 it('respeita a data da prova e permite pesquisa simultânea após ampliar o laboratório',()=>{
   expect(projects.length).toBeGreaterThanOrEqual(75);
   game().advanceDays(1);
   expect(game().startResearch('lab').ok).toBe(true);
   expect(game().startResearch('oil').ok).toBe(false);
   game().advanceDays(100);
   expect(game().save.day).toBe(7);
   expect(capacity(game().save.research)).toBe(2);
   expect(game().startResearch('rad').ok).toBe(true);
   expect(game().startResearch('oil').ok).toBe(true);
   const strategy=plan();
   game().setSession({lap:simulateTeam(game().save,strategy,strategy).laps,strategy,second:strategy});
   expect(game().recordRaceResult().ok).toBe(true);
   game().advanceDays(5);
   for(const id of ['oil','rad'])expect(game().save.research[id].status).toBe('done');
   game().advanceDays(100);
   expect(game().save.day).toBe(21);
 });
 it('preserva o acerto comum ao trocar de história',()=>{
   const original=game().save.engine.afr;
   useAppStore.setState({car:'secondEngine'});
   game().setTuning({afr:original+.2});
   const raw=game().exportSave();
   game().newGame(42);
   game().load(raw);
   expect(game().save.engine.afr).toBeCloseTo(original+.2);
   expect(game().save.secondEngine.afr).toBeCloseTo(original+.2);
 });
 it('compartilha box e não assina contratos automaticamente',()=>{
   game().advanceDays(6);
   const strategy=plan();
   strategy.stops[1]='macio';
   const result=simulateTeam(game().save,strategy,strategy);
   expect(result.cars[1].snapshots[0].queue).toBeGreaterThan(0);
   game().setSession({lap:result.laps,strategy,second:strategy});
   game().signSponsor('Valeo Parts');
   expect(game().recordRaceResult().ok).toBe(true);
   expect(game().save.season.history[0].pair).toHaveLength(2);
   expect(game().save.team.sponsorsIncome).toBe(0);
   expect(game().save.team.sponsor).toBeUndefined();
   const balance=game().save.team.cash;
   game().signSponsor('Banco Atlas');
   expect(game().save.team.sponsor).toBeUndefined();
   game().signSponsor('Vetor Pneus');
   expect(game().save.team.cash).toBe(balance);
   expect(game().save.team.sponsor).toBe('Vetor Pneus');
 });
});
