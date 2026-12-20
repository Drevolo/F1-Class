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
import type { PartSpec } from '@/game/types';

const TABS: Array<{ slot: PartSpec['slot']; label: string }> = [
  { slot: 'block', label: 'Bloco' },
  { slot: 'head', label: 'Cabeçote' },
  { slot: 'intake', label: 'Admissão' },
  { slot: 'turbo', label: 'Turbo' },
  {slot:'gearbox',label:'Câmbio'}, {slot:'crankshaft',label:'Virabrequim'}, {slot:'ecu',label:'ECU'}, {slot:'oilPump',label:'Bomba de óleo'},
  {slot:'radiator',label:'Radiador'}, {slot:'exhaust',label:'Escape'},
  { slot: 'pistons', label: 'Pistões' },
];
import {money} from '@/app/presentation';

export function WorkshopScreen(){
 const engine=useAppStore(selected);
 const {research,inventory,team,secondEngine,identity}=useAppStore(s=>s.save);
 const {buyPart,installInventoryPart,setScreen}=useAppStore.getState();
 const [tab,select]=useState<PartSpec['slot']>('block');
 const [message,show]=useState('');
 const profile=useMemo(()=>getEngineProfile(engine,getEffectiveInstalledSpecs(engine,research)),[engine,research]);
 const name=(id:string)=>PARTS.find(p=>p.id===id)!.name;
 return <ScreenFrame eyebrow="OFICINA / MONTAGEM" title="Oficina de componentes" tags={<Tag tone="green">{money(team.cash)}</Tag>} footerLeft="F1 CLASS • OFICINA" footerRight="ESTOQUE DA EQUIPE">
 <div className="split">
 <div className="stack">
 <Panel title={profile.label} right={<button className="btn btn-primary btn-sm" onClick={()=>setScreen('dyno')}>Afinar no dinamômetro →</button>}>
 <div className="workbench"><EngineSchematic profile={profile}/></div>
 </Panel>
 <Panel title="Catálogo • comprar e instalar">
 <div className="config-tabs">{TABS.map(t=><button key={t.slot} className={'config-tab '+(t.slot===tab?'active':'')} onClick={()=>{select(t.slot);show('')}}>{t.label}</button>)}</div>
 <b role="status">{message||'Preço para os dois carros. A troca de bloco adapta cabeçote, admissão e turbo.'}</b>
 <div className="config-options">
 {getPartsBySlot(tab).map(spec=>{
 const active=engine.parts[tab].specId===spec.id;
 const block=compatibility(spec.id,engine.parts.block.specId)||lock(spec,research,team.cash);
 const intact=active&&engine.parts[tab].damage===0&&secondEngine.parts[tab].damage===0;
 return <button key={spec.id} className={'part-option '+(intact?'fitted':block?'unavailable':'ready')} disabled={intact||!!block}
 onClick={()=>{

 const receipt=buyPart(spec.id);if(receipt.ok)installInventoryPart(tab,inventory.length);
 show(receipt.ok?spec.name+' • Instalação concluída nos dois carros.':receipt.message);
 }}>
 <div className="line2"><b>{spec.name}</b><strong>{money(spec.cost)}</strong></div>
 <span>{spec.torqueLimitNm?'Limite de '+spec.torqueLimitNm+' Nm':spec.basePower+' cv • '+spec.baseTorque+' Nm'} • {Math.round(spec.reliability*100)}% confiabilidade</span>
 <em>{intact?'✓ Instalada':block?'🔒 '+block:active?'Comprar reposição e instalar':'Comprar e instalar →'}</em></button>
 })}
 </div>
 </Panel></div>
 <div className="stack"><Panel title="Instalado • uso por carro">
 {DEFAULT_ENGINE_SLOTS.map(k=><button key={k} className={'piece '+(k===tab?'marked':'')} onClick={()=>{select(k);show('')}}><b>{name(engine.parts[k].specId)}</b> <span className="usage">{[engine,secondEngine].map((e,i)=><small key={i}>#{identity.numbers[i]} • {wear(e.parts[k])} · {e.parts[k].totalLaps} v</small>)}</span></button>)}
 </Panel><Panel title={'Estoque • '+inventory.length}>
 {!inventory.length&&<p>Sem peças de reserva.</p>}
 <div className="stock">{inventory.map((p,i)=>{
 const spec=PARTS.find(s=>s.id===p.specId)!;
 const reason=p.damage>=1-p.hiddenTolerance?'Quebrada':compatibility(p.specId,engine.parts.block.specId);
 const broken=!!reason;
 return <button className="piece" disabled={broken} key={i} onClick={()=>{installInventoryPart(spec.slot,i);select(spec.slot);show(spec.name+' instalada do estoque.')}}>
 {spec.name} • {wear(p)} uso <b>{broken?'🔒 '+reason:'Instalar'}</b></button>
 })}</div></Panel></div>
 </div></ScreenFrame>;
}
