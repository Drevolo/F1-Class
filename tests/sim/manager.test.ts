import {expect,it} from 'vitest';
import {contract,lineup,finishDriver} from '@/game/state/drivers';
import {createDefaultSave,serialize,deserialize} from '@/game/state/save';
import {simulateTeam,plan} from '@/game/sim/teamRace';
import {adapt,models} from '@/game/state/engine';
it('começa sem pilotos e sem pesquisas e conserva os perfis sorteados',()=>{
 const s=createDefaultSave(222);
 expect(lineup(s)).toBe(false);
 expect(s.research).toEqual({});
 expect(deserialize(serialize(s)).roster).toEqual(s.roster);
 expect(createDefaultSave(223).roster).not.toEqual(s.roster);
 const a=contract(s,0,s.roster[0].name);
 expect(contract(a,1,s.roster[0].name)).toBe(a);
 expect(lineup(contract(a,1,s.roster[1].name))).toBe(true);
});
it('usa peso e estilo em pista e registra histórico e moral',()=>{
 const s=createDefaultSave(1);
 const d=s.roster[0];
 const team=contract(contract(s,0,d.name),1,s.roster[1].name);
 const lap=()=>simulateTeam(team,plan(),plan()).cars[0].snapshots[9];
 const light=lap();d.kg+=10;
 expect(lap().lapTimeSec).toBeGreaterThan(light.lapTimeSec);
 d.style=0;const aggressive=lap();d.style=1;
 expect(lap().tyreLife).toBeGreaterThan(aggressive.tyreLife);
 const winner=finishDriver(d,'Equipe',1);
 expect(winner.wins).toBe(d.wins+1);
 expect(winner.history.at(-1)?.team).toBe('Equipe');
 expect(winner.morale).toBeGreaterThan(d.morale);
});
it('permite alternar os três motores com alimentação compatível',()=>{
 let e=createDefaultSave(1).engine;
 for(const id of [...models,...models]){
   e=adapt(e,id);
   expect(e.parts.block.specId).toBe(id);
   expect(e.parts.head.specId).toContain(id.slice(6));
   expect(e.parts.turbo.specId==='turbo-none').toBe(id==='block-v8na');
 }
});
