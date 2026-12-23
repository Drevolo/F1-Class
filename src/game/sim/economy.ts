import type { EngineConfig, StructureConfig } from '../types';
import { getPartById } from '../data/parts';

import type { SaveGame } from '../state/save';

// One guaranteed offer, one points/finish target and one high-risk offer per GP.
export const contracts = [
  {name:'Petrobrás', base:25000, bonus:0, target:0, duration:3},
  {name:'Valeo Parts', base:18500, bonus:16000, target:3, duration:3},
  {name:'Banco Atlas', base:9500, bonus:35000, target:1, duration:2},
  {name:'Rádio Horizonte', base:24000, bonus:0, target:0, duration:4},
  {name:'Vetor Pneus', base:19000, bonus:10500, target:8, duration:2},
  {name:'Órbita Telecom', base:14000, bonus:25000, target:2, duration:3},
  {name:'Café Mirante', base:26000, bonus:0, target:0, duration:2},
  {name:'Metal Serra', base:17500, bonus:14500, target:6, duration:4},
  {name:'Lume Energia', base:12500, bonus:31000, target:1, duration:4},
  {name:'Expresso Sul', base:24500, bonus:0, target:0, duration:5},
  {name:'Brisa Mineral', base:20000, bonus:8500, target:10, duration:3},
  {name:'Cronos Sport', base:10500, bonus:30000, target:2, duration:2},
  {name:'Estaleiro Azul', base:23500, bonus:0, target:0, duration:5},
  {name:'Alto Giro', base:19500, bonus:12500, target:5, duration:3},
  {name:'Solaris', base:15500, bonus:24000, target:2, duration:2},
  {name:'Rede Continental', base:25500, bonus:0, target:0, duration:2},
  {name:'Aço Norte', base:17000, bonus:18000, target:4, duration:4},
  {name:'Aero Postal', base:8500, bonus:39000, target:1, duration:3},
];
export function offers({round,year,calendar}:SaveGame['season']){
  if(round>calendar.length)return [];
  const groups=contracts.length/3;
  const group=((year-1985+round-1)%groups+groups)%groups;
  return contracts.slice(group*3,group*3+3);
}
export function payrollBreakdown(s:SaveGame){
  // More complex hardware requires extra specialists for the two cars.
  const parts=s.engine.parts;
  const specialists=(parts.turbo.specId==='turbo-quali'?8000:parts.turbo.specId==='turbo-twin'?3500:0)
    +(parts.gearbox.specId==='gearbox-6'?2000:0)+(parts.ecu.specId==='ecu-race'?1500:0);
  const drivers=s.roster.filter(d=>s.identity.drivers.includes(d.name))
    .reduce((total,d)=>total+Math.max(0,d.skill-80)*250,0);
  return {base:22000,drivers,specialists,total:22000+drivers+specialists};
}
export const prizes=[28000,20000,15000,12000,9500,7500,5500,4000,3000,2000];
export function payment(name: string | undefined, position: number) {
  const deal = contracts.find(c => c.name === name);
  if(!deal)return 0;
  return deal.base + (position > 0 && position <= deal.target ? deal.bonus : 0);
}
export function servicePrice(engine: EngineConfig, structure?: StructureConfig) {
  const engineCost = Object.values(engine.parts).reduce((cost, part) =>
    cost + (getPartById(part.specId)?.cost ?? 0) * Math.min(1, part.damage), 0);
  const structureCost = structure ? Object.values(structure.parts).reduce((cost, part) =>
    cost + (getPartById(part.specId)?.cost ?? 0) * Math.min(1, part.damage), 0) : 0;
  return Math.ceil(engineCost + structureCost);
}
