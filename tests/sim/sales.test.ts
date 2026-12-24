import {describe, expect, it} from 'vitest';
import {useAppStore} from '@/game/state/store';
import {createDefaultSave} from '@/game/state/save';
import {createPartInstance} from '@/game/state/engine';
import {contract} from '@/game/state/drivers';
import {getPartById} from '@/game/data/parts';
import {canCoverDebt,resalePrice} from '@/game/sim/economy';
import {plan} from '@/game/sim/teamRace';
import {TRACKS} from '@/game/data/tracks';

const game = useAppStore.getState;

describe('Venda de peças', () => {
  it('só oferece recuperação se as reservas puderem cobrir o déficit',()=>{
    const s=createDefaultSave(1);
    const spare=createPartInstance('turbo-stock');
    s.inventory=[spare];
    s.team.cash=-resalePrice(spare)-1;
    expect(canCoverDebt(s)).toBe(false);
    s.team.cash++;
    expect(canCoverDebt(s)).toBe(true);
    useAppStore.setState({save:s});
    game().sellInventoryPart(0,spare);
    expect(game().save.team.cash).toBe(0);
    expect(canCoverDebt(game().save)).toBe(false);
  });
  it('desconta desgaste e aceita sucata mesmo incompatível', () => {
    const s = createDefaultSave(1);
    const part = createPartInstance('head-v8na-sport');
    const cost = getPartById(part.specId)!.cost;
    expect(resalePrice(part)).toBe(Math.round(cost * .5));
    part.damage = .5;
    expect(resalePrice(part)).toBeLessThan(cost * .5);
    expect(resalePrice(part)).toBeGreaterThan(cost * .05);
    part.damage = 1 - part.hiddenTolerance;
    useAppStore.setState({save:{...s, inventory:[part]}});
    expect(game().sellInventoryPart(0, part)).toBe(Math.round(cost * .05));
    expect(game().save.inventory).toHaveLength(0);
  });

  it('vende só a unidade selecionada e protege contra confirmação repetida e corrida ativa', () => {
    const s = createDefaultSave(2);
    const a = createPartInstance('turbo-stock');
    const b = {...a};
    useAppStore.setState({save:{...s,inventory:[a,b]}});
    game().setSession({lap:1,strategy:plan()});
    expect(game().sellInventoryPart(0,a)).toBe(0);
    game().setSession(undefined);
    expect(game().sellInventoryPart(1,a)).toBe(0);
    expect(game().sellInventoryPart(-1,a)).toBe(0);
    expect(game().sellInventoryPart(0,a)).toBeGreaterThan(0);
    expect(game().sellInventoryPart(0,a)).toBe(0);
    const {inventory, team, engine, secondEngine} = game().save;
    expect(inventory[0]).toBe(b);
    expect(team.cash).toBe(s.team.cash + resalePrice(a));
    expect(engine).toBe(s.engine);
    expect(secondEngine).toBe(s.secondEngine);
  });

  it('não cria peças vendáveis alternando blocos após recarregar', () => {
    const s = createDefaultSave(3);
    useAppStore.setState({save:{...s, inventory:[createPartInstance('block-v8na')]}});
    const swap = () => game().installInventoryPart('block', game().save.inventory.findIndex(p=>p.specId.startsWith('block-')));
    swap();
    const count = game().save.inventory.length;
    game().load(game().exportSave());
    swap();
    swap();
    expect(game().save.inventory).toHaveLength(count);
    expect(resalePrice(game().save.engine.parts.head)).toBe(0);
  });

  it('preserva o crédito de estrutura no save e contabiliza apenas no próximo GP', () => {
    const s = createDefaultSave(3);
    const spare = {...s.structure.parts.chassis};
    s.inventory = [spare];
    useAppStore.setState({save:contract(contract(s,0,s.roster[0].name),1,s.roster[5].name)});
    const amount = game().sellInventoryPart(0,game().save.inventory[0]);
    expect(amount).toBeGreaterThan(0);
    for(let i=0;i<2;i++){
      game().advanceDays(20);
      game().load(game().exportSave());
      expect(game().save.team.partsSales).toBe(amount);
      expect(game().save.inventory).toHaveLength(0);
      game().setSession({lap:TRACKS[i].laps,strategy:plan()});
      expect(game().recordRaceResult().ok).toBe(true);
      const {team,season} = game().save;
      expect(season.history[i].partsSales).toBe(i===0 ? amount : 0);
      expect(team.cash).toBe(500000 + season.history.reduce((sum,r)=>sum+r.income!-r.expense!,0));
    }
  });
});
