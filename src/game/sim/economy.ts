import type { EngineConfig } from '../types';
import { getPartById } from '../data/parts';

export const contracts = [
  {name:'Petrobrás', base:18000, bonus:0, target:0},
  {name:'Valeo Parts', base:11000, bonus:18000, target:3},
  {name:'Banco Atlas', base:5000, bonus:40000, target:1},
];
export const payroll = 22000;
export function payment(name: string | undefined, position: number) {
  const deal = contracts.find(c => c.name === name);
  if(!deal)return 0;
  return deal.base + (position > 0 && position <= deal.target ? deal.bonus : 0);
}
export function servicePrice(engine: EngineConfig) {
  return Math.ceil(Object.values(engine.parts).reduce((cost, part) =>
    cost + (getPartById(part.specId)?.cost ?? 0) * Math.min(1, part.damage), 0));
}
