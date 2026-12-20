import type {PartSpec} from '../types';
import type {ResearchProgress} from './research';
import {RESEARCH_DEFS} from './research';

export interface Project {
 id:string; title:string; area:string; cost:number; days:number; needs:string[]; effect:string;
}
type Row=[string,string,string,number,number,string[],string];
const rows:Row[]=[
 ['rad','Colmeia de alumínio','Térmica',8900,4,[],'Libera o radiador de alta capacidade.'],
 ['oil','Circuito de óleo','Térmica',9400,5,[],'Libera a bomba de alto fluxo.'],
 ['dry','Cárter seco','Térmica',18500,8,['oil','liga'],'Libera a bomba de cárter seco.'],
 ['cool','Dutos de ar','Térmica',23400,9,['rad','escape'],'Aumenta em 12% a capacidade de refrigeração.'],
 ['shield','Barreira térmica','Térmica',26500,11,['cool','pistao'],'Libera pistões de longa duração.'],
 ['alloy','Núcleo compacto','Térmica',13000,5,['rad'],'Libera o radiador compacto.'],
 ['port','Dutos de admissão','Combustão',11400,5,['fluxo'],'Libera os dutos longos e a injeção de corrida.'],
 ['plenum','Plenum variável','Combustão',18600,8,['port','injecao'],'Libera o plenum de volume variável.'],
 ['ecu','Mapas de ignição','Combustão',14500,6,['injecao'],'Libera a ignição programável.'],
 ['twin','Turbinas paralelas','Combustão',31500,10,['turbo','oil'],'Libera o biturbo de corrida.'],
 ['low','Rotor de baixa inércia','Combustão',14200,6,['turbo'],'Libera o turbo de baixa inércia.'],
 ['boost','Pressão de classificação','Combustão',38800,13,['twin','ecu','cool'],'Libera o turbo de classificação.'],
 ['valves','Molas reforçadas','Mecânica',16000,7,['fluxo','liga'],'Libera cabeçotes de competição e de endurance.'],
 ['forged','Pistões de classificação','Mecânica',24500,9,['pistao','ecu'],'Libera o conjunto de pistões de classificação.'],
 ['light','Balanceamento dinâmico','Mecânica',23000,8,['virabrequim','dry'],'Libera o virabrequim aliviado.'],
 ['six','Transmissão de seis marchas','Mecânica',18500,7,['liga'],'Libera a caixa reforçada de seis marchas.'],
 ['friction','Redução de atrito','Mecânica',34000,12,['six','virabrequim'],'Reduz em 15% o desgaste da transmissão e do virabrequim.'],
 ['lab','Segunda bancada','Infraestrutura',25000,5,[],'Permite duas pesquisas simultâneas.'],
 ['lab3','Centro de protótipos','Infraestrutura',42000,12,['lab','valves'],'Permite três pesquisas simultâneas.'],
 ['crew','Treino de pit stop','Infraestrutura',16000,6,[],'Reduz o tempo de cada parada em dois segundos.'],
 ['rubber','Gestão dos pneus','Infraestrutura',26000,10,['crew','rad'],'Aumenta em 10% a duração dos três compostos.'],
];
export const projects:Project[]=[...RESEARCH_DEFS.map(d=>({
 id:d.id,title:d.title,area:['fluxo','injecao','turbo'].includes(d.id)?'Combustão':'Mecânica',
 days:d.durationDays,cost:d.cost,effect:d.effect,needs:RESEARCH_DEFS.filter(p=>p.title===d.requirement).map(p=>p.id)
})),...rows.map(([id,title,area,cost,days,needs,effect])=>({id,title,area,cost,days,needs,effect}))];
export const project=(id:string)=>projects.find(p=>p.id===id)!;
type Research=Record<string,ResearchProgress>;
export const capacity=(r:Research)=>r.lab3?.status==='done'?3:r.lab?.status==='done'?2:1;
export const activeProjects=(r:Research)=>projects.filter(p=>r[p.id]?.status==='active');
export function reason(p:Project,r:Research,cash:number){
 const missing=p.needs.filter(id=>r[id]?.status!=='done');
 if(missing.length)return 'Requer '+missing.map(id=>project(id).title).join(' + ');
 if(activeProjects(r).length>=capacity(r))return 'Todas as bancadas estão ocupadas';
 if(cash<p.cost)return 'Saldo insuficiente';
 return '';
}
export const unlock:Record<string,string>={
 'head-v6t-race':'valves','head-v6t-end':'valves','head-v8na-race':'valves','head-l4t-race':'valves',
 'pistons-race':'forged','pistons-end':'shield','crank-billet':'virabrequim','crank-light':'light',
 'intake-race-t':'port','intake-na-ram':'port','intake-plenum':'plenum','turbo-end':'low','turbo-twin':'twin',
 'turbo-quali':'boost','oil-race':'oil','oil-dry':'dry','gearbox-6':'six','radiator-race':'rad',
 'radiator-light':'alloy','ecu-race':'ecu'
};
export function lock(spec:PartSpec,r:Research,cash:number){
 const id=unlock[spec.id];
 const errors=[];
 if(id && r[id]?.status!=='done')errors.push('P&D • '+project(id).title);
 if(cash<spec.cost)errors.push('Faltam US$ '+(spec.cost-cash).toLocaleString('pt-BR'));
 return errors.join(' + ');
}
export function tick(r:Research,days:number){
 const next={...r};
 for(const p of activeProjects(r)){
   const pct=Math.min(100,r[p.id].progress+100*days/p.days);
   next[p.id]=pct>=99.9999?{status:'done',progress:100}:{status:'active',progress:pct};
 }
 return next;
}
export const raceDay=(round:number)=>7+14*(round-1);
