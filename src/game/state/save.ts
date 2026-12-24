import {contracts} from '../sim/economy';
import {raceDay} from '../data/development';
import {market,vacant,type Driver} from './drivers';
import {adapt,compatibility} from './engine';
export interface Identity { numbers:[number,number]; manager:string; story:string; name:string; color:string; drivers:[string,string] }
export function defaultIdentity():Identity {
 return {numbers:[1,2],manager:'',story:'Carreira 1',name:'Halcyon',color:'#E4442D',drivers:[vacant[0],vacant[1]]};
}
import type { Session } from '../sim/race';
import { getPartById } from '../data/parts';
import { getTrackById } from '../data/tracks';
import { createPartInstance, DEFAULT_ENGINE_SLOTS } from './engine';
import type { EngineConfig, PartInstance, SeasonState, StructureConfig, TeamEconomy } from '@/game/types';
import { STRUCTURE_SLOTS } from '@/game/types';
import { createDefaultEngine, createDefaultStructure } from './engine';
import { createDefaultCalendar } from './calendar';

export const SAVE_SCHEMA_VERSION = 8;

export interface ResearchSaveProgress {
  status: 'active' | 'done';
  progress: number;
}

export interface SaveGame {
  session?: Session;
  identity: Identity;
  roster:Driver[];
  day:number;
  secondEngine:EngineConfig;
  readings?: Record<string,string>;
  schemaVersion: number;
  seed: number;
  createdAt: string;
  team: TeamEconomy;
  season: SeasonState;
  engine: EngineConfig;
  structure: StructureConfig;
  inventory: PartInstance[];
  purchaseCount: number;
  research: Record<string, ResearchSaveProgress>;
}

export function serialize(save: SaveGame): string {
  return JSON.stringify(save);
}

export function deserialize(raw: string): SaveGame {
  const parsed: unknown = JSON.parse(raw);
  return migrate(parsed);
}

export function migrate(save: unknown): SaveGame {
  if (!save || typeof save !== 'object') throw new Error('Save inválido: formato desconhecido.');
  const record = save as Record<string, unknown>;
  const version = record.schemaVersion;
  if (version === 1) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, purchaseCount: 0, season: defaultSeason(), research: defaultResearch() });
  }
  if (version === 2) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, season: defaultSeason(record.season as SeasonState | undefined), research: defaultResearch() });
  }
  if (version === 3) {
    return validateSave({ ...record, schemaVersion: SAVE_SCHEMA_VERSION, research: defaultResearch() });
  }
  if(version === 4 || version === 5 || version === 6 || version === 7) {
    return validateSave({...record,schemaVersion:SAVE_SCHEMA_VERSION,structure:createDefaultStructure()});
  }
  if (version === SAVE_SCHEMA_VERSION) return validateSave(record);
  if (version === undefined) throw new Error('Save inválido: schemaVersion ausente.');
  throw new Error(`Save incompatível: schemaVersion ${String(version)} não suportado.`);
}

function defaultSeason(prev?: SeasonState): SeasonState {
  return {
    year: prev?.year ?? 1985,
    round: 1,
    calendar: createDefaultCalendar(),
    history: [],
    standings: [{ teamId: 'player', name: 'Equipe do Jogador', points: 0, wins: 0 }],
  };
}

export function defaultResearch(): Record<string, ResearchSaveProgress> {
  return {};
}

function validateSave(record: Record<string, unknown>): SaveGame {
  if (typeof record.seed !== 'number') throw new Error('Save inválido: seed ausente.');
  if (typeof record.createdAt !== 'string') throw new Error('Save inválido: createdAt ausente.');
  if (!record.engine || typeof record.engine !== 'object') throw new Error('Save inválido: engine ausente.');
  const team = (record.team as TeamEconomy | undefined) ?? {
    teamId: 'player', cash: 500000, sponsorsIncome: 0, salaries: 0, partsCost: 0, prizeMoney: 0,
  };
  const season = (record.season as SeasonState | undefined) ?? defaultSeason();
  if (!Array.isArray(season.calendar) || season.calendar.length === 0) season.calendar = createDefaultCalendar();
  if (!Array.isArray(season.history)) season.history = [];
  if (!Array.isArray(season.standings) || season.standings.length === 0) {
    season.standings = [{ teamId: 'player', name: 'Equipe do Jogador', points: 0, wins: 0 }];
  }
  const engine = record.engine as EngineConfig;
  if(engine.parts && !engine.parts.gearbox) engine.parts.gearbox=createPartInstance('gearbox-5');
  const secondEngine=(record.secondEngine ?? createDefaultEngine()) as EngineConfig;
  const identity:Identity={...defaultIdentity(),manager:'Chefe de equipe',drivers:['M. Leitner','T. Bianchi'],...(record.identity as Partial<Identity>)};
  const day=Number(record.day ?? (record.session?raceDay(season.round):Math.max(1,raceDay(season.round-1)+1)));
  const session = record.session as Session | undefined;
  const validPart = (part: unknown): part is PartInstance => !!part && typeof part === 'object'
    && typeof (part as PartInstance).specId === 'string'
    && [(part as PartInstance).damage, (part as PartInstance).totalLaps, (part as PartInstance).hiddenTolerance, (part as PartInstance).quality].every(Number.isFinite)
    && (part as PartInstance).damage >= 0 && (part as PartInstance).totalLaps >= 0 && (part as PartInstance).quality > 0;
  const check = (ok: boolean) => { if (!ok) throw new Error('Save inválido ou incompleto.'); };
  check(Array.isArray(identity.numbers)&&identity.numbers.length===2&&identity.numbers[0]!==identity.numbers[1]&&identity.numbers.every(n=>Number.isInteger(n)&&n>=1&&n<=99));
  check(typeof identity.manager==='string'&&identity.manager.length<=40);
  check(Number.isInteger(day)&&day>=1&&day<=raceDay(season.round));
  check(Array.isArray(identity.drivers)&&identity.drivers.length===2 &&
    [identity.story,identity.name,...identity.drivers].every(x=>typeof x==='string'&&x.trim().length>0&&x.length<=40)
    && /^#[a-f0-9]{6}$/i.test(identity.color));
  check([secondEngine.afr,secondEngine.advanceDeg,secondEngine.boostTarget,secondEngine.redlineRpm].every(Number.isFinite)
    && secondEngine.redlineRpm>0 && secondEngine.redlineRpm<30000);
  check(DEFAULT_ENGINE_SLOTS.every(slot=>validPart(secondEngine.parts[slot])&&getPartById(secondEngine.parts[slot].specId)?.slot===slot));
  check(Object.keys(engine.parts).length===DEFAULT_ENGINE_SLOTS.length);
  check(team.sponsor === undefined || typeof team.sponsor==='string');
  check([engine.afr, engine.advanceDeg, engine.boostTarget, engine.redlineRpm, team.cash, team.partsCost,
    team.salaries, team.prizeMoney, team.sponsorsIncome, team.researchCost ?? 0, team.partsSales ?? 0, record.seed].every(Number.isFinite));
  check(engine.redlineRpm > 0 && engine.redlineRpm < 30000 && team.teamId === 'player');
  check(DEFAULT_ENGINE_SLOTS.every(slot => validPart(engine.parts?.[slot])
    && (getPartById(engine.parts[slot].specId)?.slot === slot)));
  check(!record.inventory || (Array.isArray(record.inventory) && record.inventory.every(p=>validPart(p)&&!!getPartById(p.specId))));
  check(season.calendar.every((c,i) => c.round === i+1 && !!getTrackById(c.trackId) && c.completed === (c.round < season.round)));
  check(Number.isInteger(season.round) && season.round >= 1 && season.round <= season.calendar.length+1
    && Number.isInteger(season.year) && season.history.length === season.round-1);
  const deal=contracts.find(c=>c.name===team.sponsor);
  if(!deal || season.round>season.calendar.length){
    delete team.sponsor;
    delete team.sponsorUntil;
  }else{
    // Old saves had an indefinite sponsor. Start a finite term on the current GP.
    const limit=Math.min(season.calendar.length,season.round+deal.duration-1);
    team.sponsorUntil ??= limit;
    check(Number.isInteger(team.sponsorUntil) && team.sponsorUntil>=season.round && team.sponsorUntil<=limit);
  }
  // Replace only unstarted return fixtures from older careers.
  const calendar=createDefaultCalendar();
  for(const i of [10,11]){
    const entry=season.calendar[i];
    if(entry && !entry.completed && !(session && entry.round===season.round) &&
       entry.trackId===(i===10?'estoril':'jacarepagua')) entry.trackId=calendar[i].trackId;
  }
  check(season.history.every((r,i) => r.round === i+1 && r.trackId === season.calendar[i].trackId &&
    [r.points,r.position,r.prizeMoney,r.championBonus ?? 0,r.totalTimeSec,r.income ?? 0,r.partsSales ?? 0,r.expense ?? 0].every(Number.isFinite)));
  check(season.history.every(r=>r.pair===undefined || (Array.isArray(r.pair)&&r.pair.length===2&&
    r.pair.every(d=>typeof d.failed==='boolean'&&[d.position,d.points,d.stops,d.time].every(Number.isFinite)))));
  check(season.standings.every(st => typeof st.name==='string' && typeof st.teamId==='string' && Number.isFinite(st.points) && Number.isFinite(st.wins)));
  if (session !== undefined) {
    const track = getTrackById(season.calendar[season.round-1]?.trackId);
    check(session.phase===undefined||['qualifying','grid','race'].includes(session.phase));
    check(session.clock===undefined||(Number.isFinite(session.clock)&&session.clock>=0));
    const tyres = ['macio','médio','duro'];
    check(day===raceDay(season.round)&& !!track && Number.isInteger(session.lap) && session.lap >= 0 && session.lap <= track.laps);
    for (const strategy of [session.strategy,session.second??session.strategy]){
    check(strategy.stops instanceof Object && strategy.pace instanceof Object &&
      !Array.isArray(strategy.stops) && !Array.isArray(strategy.pace));
    check((strategy.next===undefined||tyres.includes(strategy.next))&&tyres.includes(strategy.start) && Object.values(strategy.stops).every(t => tyres.includes(t))
      && Object.values(strategy.pace).every(v => ['poupar','normal','atacar'].includes(v)));
    }
  }
  const legacy=!record.roster;
  const roster=(record.roster??market(record.seed,identity.drivers)) as Driver[];
  check(Array.isArray(roster)&&roster.length>=2&&roster.every(d=>typeof d.name==='string'&&Number.isInteger(d.style)&&d.style>=0&&d.style<4&&
    [d.kg,d.skill,d.fee,d.morale,d.starts,d.wins].every(Number.isFinite)&&d.fee>=0&&Array.isArray(d.history)&&d.history.every(h=>typeof h.team==='string'&&[h.style,h.wins,h.starts,h.morale].every(Number.isFinite))));
  check(identity.drivers.every((n,i)=>n===vacant[i]||roster.some(d=>d.name===n))&&identity.drivers[0]!==identity.drivers[1]);
  const inventory=(record.inventory??[]) as PartInstance[];
  if(legacy){
    for(const [i,n] of identity.drivers.entries()){
     const d=roster.find(d=>d.name===n)!;
     const wins=season.standings.find(row=>row.teamId===(i?'second':'player'))?.wins??0;
     if(season.history.length){
       d.starts+=season.history.length;d.wins+=wins;
       d.history.push({team:identity.name,style:d.style,morale:d.morale,starts:season.history.length,wins});
     }
    }
    const base=adapt(engine,engine.parts.block.specId);
    for(const [slot,p] of Object.entries(engine.parts)){
      if(compatibility(p.specId,engine.parts.block.specId)){inventory.push(p);engine.parts[slot]=base.parts[slot]}
    }
    if(engine.parts.block.specId==='block-v8na')engine.boostTarget=0;
    for(const [slot,p] of Object.entries(engine.parts)){
      if(secondEngine.parts[slot].specId!==p.specId){inventory.push(secondEngine.parts[slot]);secondEngine.parts[slot]={...p}}
    }
    Object.assign(secondEngine,{...engine,parts:secondEngine.parts});
  }
  check(DEFAULT_ENGINE_SLOTS.every(slot=>engine.parts[slot].specId===secondEngine.parts[slot].specId));
  check(!session||identity.drivers.every(n=>roster.some(d=>d.name===n)));
  const research = sanitizeResearch(record.research);
  const basicStructure = createDefaultStructure();
  const rawStructure = (record.structure as Partial<StructureConfig> | undefined)?.parts;
  const structure = { parts: { ...basicStructure.parts } };
  for (const slot of STRUCTURE_SLOTS) {
    const part = rawStructure?.[slot];
    if (validPart(part) && getPartById(part.specId)?.slot === slot) structure.parts[slot] = { ...part };
  }
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    identity,day,secondEngine,roster,
    readings:record.readings && typeof record.readings==='object'?record.readings as Record<string,string>:{},
    seed: record.seed,
    session,
    createdAt: record.createdAt,
    team,
    season,
    engine: record.engine as EngineConfig,
    structure,
    inventory,
    purchaseCount: typeof record.purchaseCount === 'number' ? record.purchaseCount : 0,
    research,
  };
}

function sanitizeResearch(value: unknown): Record<string, ResearchSaveProgress> {
  if (!value || typeof value !== 'object') return defaultResearch();
  const src = value as Record<string, unknown>;
  const out: Record<string, ResearchSaveProgress> = {};
  for (const [id, raw] of Object.entries(src)) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const status = r.status === 'done' ? 'done' : r.status === 'active' ? 'active' : null;
    const progress = typeof r.progress === 'number' ? Math.max(0, Math.min(100, r.progress)) : null;
    if (status && progress !== null) out[id] = { status, progress: status === 'done' ? 100 : progress };
  }
  return out;
}

export function createDefaultSave(seed: number): SaveGame {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    seed,roster:market(seed),day:1,identity:defaultIdentity(),secondEngine:createDefaultEngine(),readings:{},
    createdAt: '1970-01-01T00:00:00.000Z',
    team: { teamId: 'player', cash: 500000, sponsorsIncome: 0, salaries: 0, partsCost: 0, prizeMoney: 0 },
    season: defaultSeason(),
    engine: createDefaultEngine(),
    structure: createDefaultStructure(),
    inventory: [],
    purchaseCount: 0,
    research: defaultResearch(),
  };
}
