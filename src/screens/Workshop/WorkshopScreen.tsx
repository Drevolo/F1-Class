import {StructureView} from './StructureView';
import {wear,compatibility} from '@/game/state/engine';
import {lock} from '@/game/data/development';
import {selected} from '@/game/state/store';
import { useMemo, useState } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { EngineSchematic } from '@/screens/Dyno/EngineSchematic';
import { useAppStore } from '@/game/state/store';
import { PARTS, getPartsBySlot } from '@/game/data/parts';
import { DEFAULT_ENGINE_SLOTS, getEffectiveInstalledSpecs } from '@/game/state/engine';
import { getEngineProfile } from '@/game/sim';
import {tractionCapacity} from '@/game/sim/stress';
import { getHandling } from '@/game/sim/handling';
import { STRUCTURE_SLOTS, type PartSpec } from '@/game/types';
import {money} from '@/app/presentation';

const ENGINE_TABS: Array<{ slot: PartSpec['slot']; label: string }> = [
  { slot: 'block', label: 'Bloco' },
  { slot: 'head', label: 'Cabeçote' },
  { slot: 'intake', label: 'Admissão' },
  { slot: 'turbo', label: 'Turbo' },
  {slot:'gearbox',label:'Câmbio'}, {slot:'crankshaft',label:'Virabrequim'}, {slot:'ecu',label:'ECU'}, {slot:'oilPump',label:'Bomba de óleo'},
  {slot:'radiator',label:'Radiador'}, {slot:'exhaust',label:'Escape'},
  { slot: 'pistons', label: 'Pistões' },
];

const STRUCTURE_TABS: Array<{ slot: (typeof STRUCTURE_SLOTS)[number]; label: string }> = [
  { slot: 'chassis', label: 'Chassi' },
  { slot: 'suspension', label: 'Suspensão' },
  { slot: 'brakes', label: 'Freios' },
  { slot: 'aero', label: 'Aerodinâmica' },
];

export function WorkshopScreen(){
  const engine=useAppStore(selected);
  const {research,inventory,team,secondEngine,identity,structure}=useAppStore(s=>s.save);
  const {buyPart,installInventoryPart,setScreen}=useAppStore.getState();
  const [tab,select]=useState<PartSpec['slot']>('block');
  const [group,setGroup]=useState<'engine'|'structure'>('engine');
  const [message,show]=useState('');
  const profile=useMemo(()=>getEngineProfile(engine,getEffectiveInstalledSpecs(engine,research)),[engine,research]);
  const handling=useMemo(()=>getHandling(structure,research),[structure,research]);
  const name=(id:string)=>PARTS.find(p=>p.id===id)!.name;
  const isStructure=(slot:PartSpec['slot']):slot is (typeof STRUCTURE_SLOTS)[number] =>
    (STRUCTURE_SLOTS as readonly string[]).includes(slot);
  const tabs=group==='engine'?ENGINE_TABS:STRUCTURE_TABS;
  const installedSlot=isStructure(tab)?structure.parts[tab]:engine.parts[tab];
  return <ScreenFrame eyebrow="OFICINA / MONTAGEM" title="Oficina de componentes" tags={<Tag tone="green">{money(team.cash)}</Tag>} footerLeft="F1 CLASS • OFICINA" footerRight="ESTOQUE DA EQUIPE">
  <div className="split">
  <div className="stack">
  <Panel title={isStructure(tab)?'Estrutura • '+identity.name:profile.label} right={isStructure(tab)
    ?<Tag tone="yellow">USO {wear(structure.parts[tab])}</Tag>
    :<button className="btn btn-primary btn-sm" onClick={()=>setScreen('dyno')}>Afinar no dinamômetro →</button>}>
  <div className="workbench">{isStructure(tab)
    ? <StructureView selected={tab} onSelect={slot=>{select(slot);show('')}}/>
    : <EngineSchematic profile={profile}/>}</div>
  <div className="handling-summary">
   <b>DIRIGIBILIDADE</b>
   <span>Tração estimada • {Math.round(tractionCapacity(structure,handling))} cv</span>
   <span>Aderência +{handling.gripPct}%</span>
   <span>Pneus −{handling.wearPct}%</span>
   <span>Estabilidade +{handling.stabilityPct}%</span>
  </div>
  </Panel>
  <Panel title="Catálogo • comprar e instalar">
  <div className="config-tabs">
   <button className={'config-tab '+(group==='engine'?'active':'')} onClick={()=>{setGroup('engine');select('block');show('')}}>Motor e câmbio</button>
   <button className={'config-tab '+(group==='structure'?'active':'')} onClick={()=>{setGroup('structure');select('chassis');show('')}}>Estrutura do carro</button>
  </div>
  <div className="config-tabs">{tabs.map(t=><button key={t.slot} className={'config-tab '+(t.slot===tab?'active':'')} onClick={()=>{select(t.slot);show('')}}>{t.label}</button>)}</div>
  <b role="status">{message||(group==='structure'
    ?'Estrutura compartilhada pelos dois carros. Melhora aderência, pneus e estabilidade com P&D.'
    :'Preço para os dois carros. A troca de bloco adapta cabeçote, admissão e turbo.')}</b>
  <div className="config-options">
  {getPartsBySlot(tab).map(spec=>{
  const active=installedSlot.specId===spec.id;
  const block=compatibility(spec.id,engine.parts.block.specId)||lock(spec,research,team.cash);
  const intact=active&&installedSlot.damage===0&&(isStructure(tab)?structure.parts[tab].damage===0:secondEngine.parts[tab].damage===0);
  return <button key={spec.id} className={'part-option '+(intact?'fitted':block?'unavailable':'ready')} disabled={intact||!!block}
  onClick={()=>{
  const receipt=buyPart(spec.id);if(receipt.ok)installInventoryPart(tab,inventory.length);
  show(receipt.ok?spec.name+' • Instalação concluída'+(isStructure(tab)?'.':' nos dois carros.')+((spec.gripPct||spec.wearPct||spec.stabilityPct)?' Aderência +'+(spec.gripPct??0)+'%, pneus −'+(spec.wearPct??0)+'%.':''):receipt.message);
  }}>
  <div className="line2"><b>{spec.name}</b><strong>{money(spec.cost)}</strong></div>
  <span>{spec.gripPct||spec.wearPct||spec.stabilityPct
    ?'Aderência +'+(spec.gripPct??0)+'% • Pneus −'+(spec.wearPct??0)+'% • Estabilidade +'+(spec.stabilityPct??0)+'% • Suporta até '+(spec.powerLimitCv??0)+' cv'
    :spec.torqueLimitNm?'Limite de '+spec.torqueLimitNm+' Nm • Suporta até '+(spec.powerLimitCv??0)+' cv'
    :spec.powerLimitCv?'Suporta até '+spec.powerLimitCv+' cv':spec.basePower+' cv • '+spec.baseTorque+' Nm'} • {Math.round(spec.reliability*100)}% confiabilidade</span>
  <em>{intact?'✓ Instalada':block?'🔒 '+block:active?'Comprar reposição e instalar':'Comprar e instalar →'}</em></button>
  })}
  </div>
  </Panel></div>
  <div className="stack"><Panel title="Instalado • uso por carro">
  {DEFAULT_ENGINE_SLOTS.map(k=><button key={k} className={'piece '+(k===tab?'marked':'')} onClick={()=>{setGroup('engine');select(k);show('')}}><b>{name(engine.parts[k].specId)}</b> <span className="usage">{[engine,secondEngine].map((e,i)=><small key={i}>#{identity.numbers[i]} • {wear(e.parts[k])} · {e.parts[k].totalLaps} v</small>)}</span></button>)}
  {STRUCTURE_SLOTS.map(k=><button key={k} className={'piece '+(k===tab?'marked':'')} onClick={()=>{setGroup('structure');select(k);show('')}}><b>{name(structure.parts[k].specId)}</b> <span className="usage"><small>Estrutura • {wear(structure.parts[k])} · {structure.parts[k].totalLaps} v</small></span></button>)}
  </Panel><Panel title={'Estoque • '+inventory.length}>
  {!inventory.length&&<p>Sem peças de reserva.</p>}
  <div className="stock">{inventory.map((p,i)=>{
  const spec=PARTS.find(s=>s.id===p.specId)!;
  const reason=p.damage>=1-p.hiddenTolerance?'Quebrada':compatibility(p.specId,engine.parts.block.specId);
  const broken=!!reason;
  return <button className="piece" disabled={broken} key={i} onClick={()=>{installInventoryPart(spec.slot,i);select(spec.slot);setGroup(isStructure(spec.slot)?'structure':'engine');show(spec.name+' instalada do estoque.')}}>
  {spec.name} • {wear(p)} uso <b>{broken?'🔒 '+reason:'Instalar'}</b></button>
  })}</div></Panel></div>
  </div></ScreenFrame>;
}
