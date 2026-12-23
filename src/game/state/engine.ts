import {trims} from '../sim/calibration';
import {getEngineProfile} from '../sim/engineProfile';
import type { EngineConfig, PartInstance, PartSpec, StructureConfig } from '@/game/types';
import { STRUCTURE_SLOTS } from '@/game/types';
import { PARTS } from '@/game/data/parts';
import { createRng, randRange } from '@/game/sim/rng';
import { applyResearchBonuses, type ResearchProgress } from '@/game/data/research';

export const DEFAULT_ENGINE_SLOTS = [
  'block',
  'head',
  'pistons',
  'crankshaft',
  'intake',
  'turbo',
  'exhaust',
  'ecu',
  'radiator',
  'oilPump',
  'gearbox',
] as const;

// Baseline 1985: V6 Turbo 1.5L (regulamento 1985 permite 1.5T ou 3.0 NA)
const DEFAULT_PART_IDS: Record<(typeof DEFAULT_ENGINE_SLOTS)[number], string> = {
  block: 'block-v6t',
  head: 'head-v6t-stock',
  pistons: 'pistons-cast',
  crankshaft: 'crank-stock',
  intake: 'intake-mech-t',
  turbo: 'turbo-stock',
  exhaust: 'exhaust-stock',
  ecu: 'ecu-stock',
  radiator: 'radiator-std',
  oilPump: 'oil-stock',
  gearbox: 'gearbox-5',
};

// Basic 1985 structural kit: no P&D required, no handling bonus.
const DEFAULT_STRUCTURE_IDS: Record<(typeof STRUCTURE_SLOTS)[number], string> = {
  chassis: 'chassis-tub-steel',
  suspension: 'susp-steel',
  brakes: 'brakes-iron',
  aero: 'aero-basic',
};

export function createPartInstance(specId: string): PartInstance {
  return { specId, quality: 1, damage: 0, hiddenTolerance: 0.01, totalLaps: 0 };
}

// Deterministic "manufacturing tolerance" per purchase (not per tick).
export function createPurchasedPartInstance(
  specId: string,
  seed: number,
  purchaseIndex: number,
): PartInstance {
  const rng = createRng((seed ^ ((purchaseIndex + 1) * 2654435761)) >>> 0);
  const quality = Number(randRange(rng, 0.97, 1.03).toFixed(4));
  const hiddenTolerance = Number(randRange(rng, 0, 0.03).toFixed(4));
  return { specId, quality, damage: 0, hiddenTolerance, totalLaps: 0 };
}

export function createDefaultEngine(): EngineConfig {
  const parts: Record<string, PartInstance> = {};
  for (const slot of DEFAULT_ENGINE_SLOTS) {
    parts[slot] = createPartInstance(DEFAULT_PART_IDS[slot]);
  }
  return {
    parts,
    afr: 12.2,
    advanceDeg: 26,
    boostTarget: 1.4,
    redlineRpm: 9200,
  };
}

export function createDefaultStructure(): StructureConfig {
  const parts = {} as Record<(typeof STRUCTURE_SLOTS)[number], PartInstance>;
  for (const slot of STRUCTURE_SLOTS) parts[slot] = createPartInstance(DEFAULT_STRUCTURE_IDS[slot]);
  return { parts };
}

export function getInstalledStructureSpecs(structure: StructureConfig): PartSpec[] {
  const specs: PartSpec[] = [];
  for (const slot of STRUCTURE_SLOTS) {
    const inst = structure.parts[slot];
    const spec = inst && PARTS.find((p) => p.id === inst.specId);
    if (spec) specs.push(spec);
  }
  return specs;
}

/** Installed structure specs with completed P&D bonuses applied. */
export function getEffectiveStructureSpecs(
  structure: StructureConfig,
  research: Record<string, ResearchProgress>,
): PartSpec[] {
  return applyResearchBonuses(getInstalledStructureSpecs(structure), research);
}

export function getInstalledSpecs(engine: EngineConfig): PartSpec[] {
  const specs: PartSpec[] = [];
  for (const slot of DEFAULT_ENGINE_SLOTS) {
    const inst = engine.parts[slot];
    if (!inst) continue;
    const spec = PARTS.find((p) => p.id === inst.specId);
    if (spec) specs.push(spec);
  }
  return specs;
}

/** Installed specs with completed P&D bonuses applied (use for sim/dyno/race). */
export function getEffectiveInstalledSpecs(
  engine: EngineConfig,
  research: Record<string, ResearchProgress>,
): PartSpec[] {
  return applyResearchBonuses(getInstalledSpecs(engine), research);
}

export function getSpecForSlot(engine: EngineConfig, slot: string): PartSpec | undefined {
  const inst = engine.parts[slot];
  if (!inst) return undefined;
  return PARTS.find((p) => p.id === inst.specId);
}

export const models=['block-l4t','block-v6t','block-v8na'];
export function adapt(engine:EngineConfig,block:string){
 const parts={...engine.parts};
 const na=block==='block-v8na';
 const head=na?'head-v8na-sport':block==='block-v6t'?'head-v6t-stock':'head-l4t-road';
 const replacements:Record<string,string>={block,head};
 if(na||parts.turbo.specId==='turbo-none'||compatibility(parts.intake.specId,block)){
   replacements.turbo=na?'turbo-none':'turbo-stock';
   replacements.intake=na?'intake-carbs-na':'intake-injection-t';
 }
 for(const [slot,id] of Object.entries(replacements))if(parts[slot].specId!==id)parts[slot]=createPartInstance(id);
 const updated={...engine,parts};
 const specs=getInstalledSpecs(updated);
 return {...updated,...trims(getEngineProfile(updated,specs),specs).race};
}
export function compatibility(id:string,block:string){
 if(id.startsWith('head-')&&!id.startsWith('head-'+block.slice(6)+'-'))return 'Requer bloco '+id.split('-')[1].toUpperCase();
 const na=block==='block-v8na';
 if(id.startsWith('turbo-')&&(na!==(id==='turbo-none')))return na?'Requer bloco turbo':'Requer V8 aspirado';
 if(id.startsWith('intake-')&&id!=='intake-plenum'&&na!==id.includes('-na'))return na?'Requer bloco turbo':'Requer V8 aspirado';
 return '';
}
export function wear(part:PartInstance){
 return (part.damage>0&&part.damage<.0001?'<0,01':(part.damage*100).toLocaleString('pt-BR',{maximumFractionDigits:2}))+'%';
}
