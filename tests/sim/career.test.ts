import {contract} from '@/game/state/drivers';
import {beforeEach,describe,it,expect} from 'vitest';
import {useAppStore} from '@/game/state/store';
import {getEffectiveInstalledSpecs} from '@/game/state/engine';
import {getTrackById} from '@/game/data/tracks';
import {PARTS} from '@/game/data/parts';
import {simulateTeam,plan} from '@/game/sim/teamRace';
import {runRace,type Strategy} from '@/game/sim/race';
import rules from '@/game/data/rules.json';
import {deserialize} from '@/game/state/save';

const game=useAppStore.getState;
const base:Strategy={start:'médio',pace:{},stops:{}};
function simulate(strategy=base){
  const {engine,research,season,seed}=game().save;
  const track=getTrackById(season.calendar[season.round-1].trackId)!;
  return runRace(engine,getEffectiveInstalledSpecs(engine,research),rules,track,seed+track.laps+season.round,strategy);
}

describe('Carreira',()=>{
  beforeEach(()=>{game().newGame(1);const s=game().save;useAppStore.setState({save:contract(contract(s,0,s.roster[0].name),1,s.roster[5].name)})});
  it('disputa doze provas, sem reaproveitar resultados ou deixar de aplicar desgaste',()=>{
    game().signSponsor('Valeo Parts');
    game().signSponsor('Banco Atlas');
    expect(game().save.team.sponsor).toBe('Banco Atlas');
    for(let round=1;round<=12;round++){
      game().advanceDays(20);
      const strategy:Strategy={...base,stops:{32:'duro'}};
      const race=simulate(strategy);
      expect(race.failed).toBe(false);
      game().setSession({lap:race.completedLaps,strategy});
      expect(game().recordRaceResult().ok).toBe(true);
      const {season,team,engine}=game().save;
      expect(season.standings.reduce((v,s)=>v+s.points,0)).toBe(25*round);
      expect(season.standings.reduce((v,s)=>v+s.wins,0)).toBe(round);
      expect(team.cash).toBe(500000+team.sponsorsIncome+team.prizeMoney-team.partsCost-team.salaries);
      expect(engine.parts.pistons.totalLaps).toBe(season.history.at(-1)?.pair?.[0].laps);
      expect(engine.parts.pistons.totalLaps).toBeGreaterThan(0);
      expect(engine.parts.pistons.totalLaps).toBeLessThanOrEqual(race.totalLaps);
      expect(game().recordRaceResult().ok).toBe(false);
      expect(game().save.season.history).toHaveLength(round);
      expect(game().resetEngineWear()).toBe(true);
      useAppStore.setState({car:'secondEngine'});
      expect(game().resetEngineWear()).toBe(true);
      game().load(game().exportSave());
    }
    const balance=game().save.team.cash;
    game().nextSeason();
    expect(game().save.season.year).toBe(1986);
    expect(game().save.team.cash).toBe(balance);
    expect(game().save.season.history).toHaveLength(0);
  });
  it('retoma na mesma volta e usa o mesmo desgaste e tempo de pit',()=>{
    const strategy:Strategy={start:'macio',pace:{8:'poupar'},stops:{22:'duro'}};
    game().advanceDays(10);
    const first=simulate(strategy);
    const before=simulate({...strategy,stops:{}});
    expect(first.snapshots.slice(0,21)).toEqual(before.snapshots.slice(0,21));
    expect(first.snapshots[21].pitSeconds).toBeGreaterThanOrEqual(16);
    expect(first.snapshots[21].tyreLife).toBeGreaterThan(95);
    game().setSession({lap:22,strategy});
    expect(game().recordRaceResult().ok).toBe(false);
    game().load(game().exportSave());
    expect(game().screen).toBe('race');
    expect(simulate(game().save.session!.strategy)).toEqual(first);
  });
  it('registra a quebra sem vitória nem prêmio e permite revisão',()=>{
    game().advanceDays(10);
    game().setTuning({afr:14.5,advanceDeg:39,boostTarget:4,redlineRpm:12000});
    const race=simulate();
    expect(race.failed).toBe(true);
    expect(race.failureReport?.cause).toBeTruthy();
    const team=simulateTeam(game().save,base,plan('duro'));
    game().setSession({lap:team.laps,strategy:base});
    expect(game().recordRaceResult().ok).toBe(true);
    expect(game().save.season.history[0].pair?.[0]).toMatchObject({failed:true,points:0});
    expect(game().save.season.history[0].pair?.[1].failed).toBe(true);
    const cash=game().save.team.cash;
    expect(game().resetEngineWear()).toBe(true);
    expect(game().save.team.cash).toBeLessThan(cash);
  });
  it('cobre o catálogo, compras, compatibilidade dos slots e bloqueios',()=>{
    expect(new Set(PARTS.map(p=>p.id)).size).toBe(40);
    const previous=game().save.engine.parts.block;
    game().buyPart('block-l4t');
    game().installInventoryPart('head',0);
    expect(game().save.inventory).toHaveLength(1);
    game().installInventoryPart('block',0);
    expect(game().save.inventory[0]).toEqual(previous);
    expect(game().buyPart('turbo-quali').ok).toBe(false);
    expect(game().save.secondEngine.parts.block.specId).toBe('block-l4t');
  });
  it('migra o câmbio e rejeita peças inválidas sem substituir o jogo',()=>{
    const raw=JSON.parse(game().exportSave());
    delete raw.engine.parts.gearbox;
    expect(deserialize(JSON.stringify(raw)).engine.parts.gearbox.specId).toBe('gearbox-5');
    raw.engine.parts.block.specId='unknown';
    const prev=game().save;
    expect(()=>game().load(JSON.stringify(raw))).toThrow();
    expect(game().save).toBe(prev);
  });
});
