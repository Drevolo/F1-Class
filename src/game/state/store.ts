import {adapt,compatibility} from './engine';
import {settle} from '../sim/teamRace';
import {raceDay,tick,reason,project,lock} from '../data/development';
import type {Session} from '../sim/race';
import {offers,resalePrice,servicePrice} from '../sim/economy';
import { create } from 'zustand';
import { createDefaultSave, deserialize, serialize, type SaveGame } from './save';
import { createPurchasedPartInstance } from './engine';
import { getPartById } from '@/game/data/parts';
import { STRUCTURE_SLOTS, type PartInstance } from '@/game/types';

export type ScreenId =
  | 'dashboard' | 'workshop' | 'dyno' | 'garage' | 'rnd' | 'calendar' | 'race' | 'standings' | 'finance';

interface GameSlice {
  save: SaveGame;
  newGame: (seed: number) => void;
  load: (raw: string) => void;
  exportSave: () => string;
  setSession: (session: Session | undefined) => void;
  signSponsor: (name: string) => void;
  nextSeason: () => void;
  setTuning: (patch: Partial<Pick<SaveGame['engine'], 'afr' | 'advanceDeg' | 'boostTarget' | 'redlineRpm'>>) => void;
  applyEnduranceWear: (finalParts: Record<string, PartInstance>) => void;
  resetEngineWear: (target?:'engine'|'secondEngine') => boolean;
  buyPart: (specId: string) => { ok: boolean; message: string };
  sellInventoryPart: (index: number, expected: PartInstance) => number;
  installInventoryPart: (slot: string, inventoryIndex: number) => void;
  advanceDays:(days:number)=>void;
  car:'engine'|'secondEngine';
  recordRaceResult: () => { ok: boolean; message: string };
  startResearch: (id: string) => { ok: boolean; message: string };
}

interface UiSlice {
  revision:number;
  screen: ScreenId;
  setScreen: (screen: ScreenId) => void;
}

export type AppStore = GameSlice & UiSlice;

export const selected=(s:AppStore)=>s.save.engine;
export const useAppStore = create<AppStore>((set, get) => ({
  save: createDefaultSave(1),
  car:'engine',revision:0, screen: 'dashboard',
  newGame: (seed: number) => set({ save: createDefaultSave(seed),screen:'dashboard',car:'engine',revision:get().revision+1 }),
  load: (raw: string) => {
    const save = deserialize(raw);
    set({save, screen:save.session?'race':'dashboard', car:'engine',revision:get().revision+1});
  },
  exportSave: () => serialize(get().save),
  setSession: session => set(s => ({save: {...s.save, session}})),
  signSponsor: name => set(({save}) => {
    const deal=offers(save.season).find(c=>c.name===name);
    if(save.session || save.team.sponsor || !deal)return {};
    const sponsorUntil=Math.min(save.season.calendar.length,save.season.round+deal.duration-1);
    return {save:{...save,team:{...save.team,sponsor:name,sponsorUntil}}};
  }),
  nextSeason: () => set(({save}) => {
    if (save.season.round <= save.season.calendar.length || save.team.cash < 0) return {};
    const fresh = createDefaultSave(save.seed + 1);
    return {screen:'dashboard',save:{...save, day:1, seed: fresh.seed, season:{...fresh.season,year: save.season.year+1},
      team:{...fresh.team,cash:save.team.cash}}};
  }),
  setTuning: (patch) => set((s) => ({ save: { ...s.save, engine:{...s.save.engine,...patch,boostTarget:s.save.engine.parts.block.specId==='block-v8na'?0:patch.boostTarget??s.save.engine.boostTarget},secondEngine:{...s.save.secondEngine,...patch,boostTarget:s.save.engine.parts.block.specId==='block-v8na'?0:patch.boostTarget??s.save.engine.boostTarget} } })),
  applyEnduranceWear: (finalParts) => set(({save})=>{
    const second={...save.secondEngine.parts};
    for(const [slot,p] of Object.entries(finalParts)){
      const base=save.engine.parts[slot],other=second[slot];
      second[slot]={...other,damage:Math.min(1.5,other.damage+Math.max(0,p.damage-base.damage)),
        totalLaps:other.totalLaps+Math.max(0,p.totalLaps-base.totalLaps)};
    }
    return {save:{...save,engine:{...save.engine,parts:{...finalParts}},secondEngine:{...save.secondEngine,parts:second}}};
  }),
  resetEngineWear: target => {
    const {save} = get(); const car=target??get().car;
    const cost = servicePrice(save[car], save.structure);
    if (cost > save.team.cash) return false;
    const parts = Object.fromEntries(Object.entries(save[car].parts).map(([k,p])=>[k,{...p,damage:0,totalLaps:0}]));
    const structure = {parts:Object.fromEntries(Object.entries(save.structure.parts).map(([k,p])=>[k,{...p,damage:0,totalLaps:0}])) as typeof save.structure.parts};
    set({save:{...save,[car]:{...save[car],parts},structure,team:{...save.team,cash:save.team.cash-cost,partsCost:save.team.partsCost+cost}}});
    return true;
  },
  buyPart: (specId: string) => {
    const spec = getPartById(specId);
    if (!spec) return { ok: false, message: 'Peça não encontrada.' };
    const s = get().save;
    const error=compatibility(specId,s.engine.parts.block.specId)||lock(spec,s.research,s.team.cash);
    if(error)return {ok:false,message:error};
    if (s.team.cash < spec.cost) return { ok: false, message: 'Saldo insuficiente.' };
    const idx = s.purchaseCount;
    const instance = createPurchasedPartInstance(specId, s.seed, idx);
    set((state) => ({
      save: {
        ...state.save,
        purchaseCount: idx + 1,
        inventory: [...state.save.inventory, instance],
        team: { ...state.save.team, cash: state.save.team.cash - spec.cost, partsCost: state.save.team.partsCost + spec.cost },
      },
    }));
    return { ok: true, message: `${spec.name} comprada.` };
  },
  sellInventoryPart: (index, expected) => {
    const {save} = get();
    const {inventory, team} = save;
    if (save.session || !Number.isInteger(index) || !expected || inventory[index] !== expected) return 0;
    const price = resalePrice(expected);
    if (!(price > 0)) return 0;
    set({save: {
      ...save,
      inventory: inventory.filter((_, i) => i !== index),
      team: {...team, cash: team.cash + price, partsSales: (team.partsSales ?? 0) + price},
    }});
    return price;
  },
  installInventoryPart: (slot: string, inventoryIndex: number) =>
    set((state) => {
      const inv = [...state.save.inventory];
      const part = inv[inventoryIndex];
      if (!part || getPartById(part.specId)?.slot !== slot) return state;
      if ((STRUCTURE_SLOTS as readonly string[]).includes(slot)) {
        inv.splice(inventoryIndex, 1);
        inv.push(state.save.structure.parts[slot as (typeof STRUCTURE_SLOTS)[number]]);
        return {save:{...state.save,inventory:inv,structure:{parts:{...state.save.structure.parts,[slot]:{...part}}}}};
      }
      const {engine,secondEngine}=state.save;
      if(compatibility(part.specId,engine.parts.block.specId)||part.damage>=1-part.hiddenTolerance)return state;
      inv.splice(inventoryIndex,1);
      // Adaptações gratuitas voltam com o bloco e não geram estoque para revenda.
      function stock(old: PartInstance) {
        if (!old.bundled && old.specId !== 'turbo-none') inv.push(old);
      }
      stock(engine.parts[slot]);
      function install(e:typeof engine){
        const config=slot==='block'&&part.specId!==e.parts.block.specId?adapt(e,part.specId):e;
        const parts = {...config.parts, [slot]: {...part}};
        if (config !== e) {
          for (const [key, fitted] of Object.entries(config.parts)) {
            if (key !== slot && fitted !== e.parts[key]) parts[key] = {...fitted, bundled: true};
          }
        }
        return {...config, parts};
      }
      const first=install(engine);
      for(const [k,p] of Object.entries(engine.parts))if(k!==slot&&first.parts[k]!==p)stock(p);
      return {save:{...state.save,inventory:inv,engine:first,secondEngine:install(secondEngine)}};
    }),
  recordRaceResult: () => {
    const save=settle(get().save);
    if(!save)return {ok:false,message:'Resultado indisponível.'};
    set({save});
    return {ok:true,message:'Resultado registrado.'};
  },
  advanceDays: days=>set(({save})=>{
    if(save.session||save.season.round>save.season.calendar.length||!Number.isInteger(days)||days<1)return {};
    const delta=Math.min(days,raceDay(save.season.round)-save.day);
    if(delta<=0)return {};
    return {save:{...save,day:save.day+delta,research:tick(save.research,delta)}};
  }),
  startResearch:id=>{
    const def=project(id), {save}=get();
    if(!def||save.research[id]||save.session)return {ok:false,message:'Projeto indisponível.'};
    const err=reason(def,save.research,save.team.cash);
    if(err)return {ok:false,message:err};
    const team={...save.team,cash:save.team.cash-def.cost,researchCost:(save.team.researchCost??0)+def.cost};
    set({save:{...save,team,research:{...save.research,[id]:{status:'active',progress:0}}}});
    return {ok:true,message:def.title+' iniciada.'};
  },
  setScreen: (screen: ScreenId) => set({screen:get().save.session?'race':screen}),
}));