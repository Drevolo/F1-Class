import type { EngineConfig, PartInstance, StructureConfig } from '../types';
import { STRUCTURE_SLOTS } from '../types';
import { getPartById } from '../data/parts';

import type { SaveGame } from '../state/save';
import type { SeasonState } from '../types';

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
  const structure=s.structure?.parts;
  const specialists=(parts.turbo.specId==='turbo-quali'?8000:parts.turbo.specId==='turbo-twin'?3500:0)
    +(parts.gearbox.specId==='gearbox-6'?2000:0)+(parts.ecu.specId==='ecu-race'?1500:0)
    +(structure?(
      (structure.chassis.specId==='chassis-honeycomb'?5000:structure.chassis.specId==='chassis-carbon'?3000:structure.chassis.specId==='chassis-aluminium'?1200:0)
      +(structure.suspension.specId==='susp-active'?4000:structure.suspension.specId==='susp-pushrod'?1800:0)
      +(structure.brakes.specId==='brakes-vent'?2000:structure.brakes.specId==='brakes-carbon'?1000:0)
      +(structure.aero.specId==='aero-active'?4000:structure.aero.specId==='aero-diffuser'?1800:0)
    ):0);
  const drivers=s.roster.filter(d=>s.identity.drivers.includes(d.name))
    .reduce((total,d)=>total+Math.max(0,d.skill-80)*250,0);
  const base=22000;
  return {base,drivers,specialists,total:base+drivers+specialists};
}
// Only classified cars receive a payout. Midfield finishes help fund development.
export const prizes=[
  28000,22500,20000,18000,16500,15000,14000,13000,12000,11000,
  10000,9000,8000,7000,6000,5000,4200,3400,2600,2000,
];
// Prize growth follows the grid's development and stops after the third year.
export function prizeFor(position:number,year:number){
  const base=prizes[position-1]??0;
  const seasons=Math.min(2,Math.max(0,year-1985));
  return base+seasons*Math.min(8500,Math.round(base*.45));
}
/** Awarded once at the last GP when one of the player's drivers wins the title. */
export const CHAMPION_PRIZE = 250000;
/** Sponsor raise per team win in the current season, as a share of the deal's base. */
export const WIN_SPONSOR_RATE = 0.15;

export function playerWins(standings: SeasonState['standings']) {
  return standings
    .filter(st => st.teamId === 'player' || st.teamId === 'second' || st.teamId.startsWith('former/'))
    .reduce((sum, st) => sum + st.wins, 0);
}

export function sponsorWinBonus(name: string | undefined, wins: number) {
  const deal = contracts.find(c => c.name === name);
  if (!deal) return 0;
  return Math.round(deal.base * WIN_SPONSOR_RATE * Math.max(0, wins));
}

export function payment(name: string | undefined, position: number, wins = 0) {
  const deal = contracts.find(c => c.name === name);
  if(!deal)return 0;
  return deal.base + (position > 0 && position <= deal.target ? deal.bonus : 0) + sponsorWinBonus(name, wins);
}
// Labor is capped per group. Materials depend on each part’s wear.
const SERVICE_LABOR_RATE = 0.10;
const SERVICE_REPLACEMENT_RATE = 0.85;

export function resalePrice(part: PartInstance) {
  const cost = getPartById(part.specId)?.cost ?? 0;
  if (part.bundled || !cost) return 0;
  const life = 1 - part.hiddenTolerance;
  const remaining = life > 0 ? Math.max(0, 1 - Math.max(0, part.damage) / life) : 0;
  return Math.round(cost * (0.05 + 0.45 * remaining));
}

export function servicePrice(engine: EngineConfig, structure?: StructureConfig) {
  return serviceGroup(Object.values(engine.parts)) +
    (structure ? serviceGroup(STRUCTURE_SLOTS.map(slot=>structure.parts[slot])) : 0);
}

function serviceGroup(installed: PartInstance[]) {
  const catalog = installed.reduce((sum, part) => sum + (getPartById(part.specId)?.cost ?? 0), 0);
  const worn = installed.reduce((sum, part) =>
    sum + (getPartById(part.specId)?.cost ?? 0) * Math.min(1, part.damage), 0);
  if (worn <= 0) return 0;
  // Minor wear needs a shorter inspection than a full rebuild.
  const labor=Math.min(1, .35 + 6.5 * worn / catalog);
  return Math.ceil(catalog * SERVICE_LABOR_RATE * labor + worn * SERVICE_REPLACEMENT_RATE);
}

export function canCoverDebt({team,inventory}:SaveGame){
  return team.cash<0 && inventory.reduce((total,p)=>total+resalePrice(p),team.cash)>=0;
}

export function nextRaceBudget(save: SaveGame) {
  const {team,season,engine,secondEngine,structure}=save;
  const guaranteed=payment(team.sponsor,0,playerWins(season.standings));
  const wages=payrollBreakdown(save).total;
  // The first service restores the common chassis for both cars.
  const maintenance=servicePrice(engine,structure)+servicePrice(secondEngine);
  const afterService=team.cash+guaranteed-wages-maintenance;
  return {maintenance, afterService};
}
