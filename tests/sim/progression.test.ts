import {describe,it,expect} from 'vitest';
import {createDefaultSave,deserialize,serialize} from '@/game/state/save';
import {contract} from '@/game/state/drivers';
import {useAppStore} from '@/game/state/store';
import {getHandling} from '@/game/sim/handling';
import {plan,simulateTeam} from '@/game/sim/teamRace';
import {contracts,offers,payment,payrollBreakdown,playerWins,prizes} from '@/game/sim/economy';
import {routePath} from '@/game/data/routes';
import {TRACKS} from '@/game/data/tracks';
import {createPartInstance} from '@/game/state/engine';

const game=useAppStore.getState;
describe('Calendário e progressão',()=>{
  it('tem doze percursos e preserva o calendário antigo das etapas já corridas',()=>{
    const s=createDefaultSave(1);
    expect(new Set(s.season.calendar.map(e=>routePath(e.trackId))).size).toBe(12);
    expect(TRACKS.every(t=>t.km>0)).toBe(true);
    s.season.calendar[10].trackId='estoril';
    s.season.calendar[11].trackId='jacarepagua';
    s.team.sponsor='Banco Atlas';
    const loaded=deserialize(serialize(s));
    expect(loaded.season.calendar.slice(-2).map(e=>e.trackId)).toEqual(['spa','adelaide']);
    expect(loaded.team.sponsorUntil).toBe(2);
    s.season.round=12;
    s.day=160;
    s.season.history=s.season.calendar.slice(0,11).map(e=>{
      e.completed=true;
      return {...e,position:1,points:9,prizeMoney:28000,totalTimeSec:5000,failed:false};
    });
    expect(deserialize(serialize(s)).season.calendar[10].trackId).toBe('estoril');
  });
  it('aplica a mesma dirigibilidade e os mesmos benefícios de P&D para todas as equipes',()=>{
    const s=createDefaultSave(7);
    s.season.year=1988;
    const {configs}=simulateTeam(s,plan(),plan());
    for(const c of configs){
      expect(c.handling).toEqual(getHandling(c.structure,c.research));
    }
    const leader=configs[2];
    expect(leader.handling.gripPct).toBe(24);
    expect(leader.handling.pitSeconds).toBe(4);
    expect(leader.handling.tyreLife).toBeGreaterThan(1);
    expect(leader.power).toBeGreaterThan(950);
  });
  it('desenvolve o grid sem alterar o carro do jogador e limita a evolução',()=>{
    const s=createDefaultSave(42);
    const race=(year:number)=>{
      s.season.year=year;
      return simulateTeam(s,plan(),plan()).configs.map(c=>c.power);
    };
    const first=race(1985),second=race(1986),late=race(1988);
    expect(first[0]).toBe(late[0]);
    expect(first[2]).toBeLessThan(second[2]);
    expect(second[2]).toBeLessThan(late[2]);
    expect(late).toEqual(race(1995));
  });
});
describe('Contratos e caixa',()=>{
  it('rotaciona três opções e mantém uma proposta de renda fixa',()=>{
    const {season}=createDefaultSave(1);
    const seen=new Set<string>();
    for(let round=1;round<=12;round++){
      const list=offers({...season,round});
      expect(list).toHaveLength(3);
      expect(list.filter(c=>!c.bonus)).toHaveLength(1);
      list.forEach(c=>seen.add(c.name));
    }
    expect(seen.size).toBe(contracts.length);
    expect(offers({...season,round:13})).toEqual([]);
    expect(payment('Banco Atlas',0)).toBe(9500);
    expect(payment('Banco Atlas',1)).toBe(44500);
  });
  it('cobra os especialistas pelos dois carros uma vez por GP',()=>{
    const s=createDefaultSave(3);
    const before=payrollBreakdown(s);
    s.engine.parts.turbo=createPartInstance('turbo-quali');
    expect(payrollBreakdown(s).total-before.total).toBe(8000);
  });
  it('reconcilia cada GP, inclusive vencimento, recarga e encerramento da temporada',()=>{
    const s=createDefaultSave(3);
    useAppStore.setState({save:contract(contract(s,0,s.roster[0].name),1,s.roster[5].name)});
    game().signSponsor('Banco Atlas');
    for(let round=1;round<=12;round++){
      if(round===12){
        game().signSponsor(offers(game().save.season)[0].name);
        expect(game().save.team.sponsorUntil).toBe(12);
      }
      game().advanceDays(20);
      game().load(game().exportSave());
      const before=game().save;
      expect(before.team.sponsor!==undefined).toBe(round<=2||round===12);
      game().setSession({lap:TRACKS[round-1].laps,strategy:plan()});
      expect(game().recordRaceResult().ok).toBe(true);
      const {team,season}=game().save;
      const gp=season.history.at(-1)!;
      const award=gp.pair!.reduce((v,c)=>v+(prizes[c.position-1]??0),0);
      expect(team.cash).toBe(before.team.cash+award+payment(before.team.sponsor,gp.position,playerWins(season.standings))-payrollBreakdown(before).total);
      expect(team.cash).toBe(500000+season.history.reduce((v,r)=>v+r.income!-r.expense!,0));
      if(round===2||round===12)expect(team.sponsorUntil).toBeUndefined();
    }
  });
});
