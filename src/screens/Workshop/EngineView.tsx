import {useState} from 'react';
import {EngineSection} from '../Dyno/EngineSection';
import {EngineSchematic} from '../Dyno/EngineSchematic';
import {useAppStore} from '@/game/state/store';
import {DEFAULT_ENGINE_SLOTS,wear} from '@/game/state/engine';
import {getPartById} from '@/game/data/parts';
import type {EngineProfile} from '@/game/sim/engineProfile';
import {benchMotion} from '../Dyno/animateBench';
import './engine.css';

type Slot=typeof DEFAULT_ENGINE_SLOTS[number];
export const engineLabels:Record<Slot,string>={
  block:'Bloco', head:'Cabeçote', pistons:'Pistões', crankshaft:'Virabrequim',
  intake:'Admissão', turbo:'Turbo', exhaust:'Escape', ecu:'ECU',
  radiator:'Radiador', oilPump:'Bomba de óleo', gearbox:'Câmbio',
};

type Props={profile:EngineProfile} & (
  {selected:Slot;onSelect:(key:Slot)=>void;rpm?:never;boost?:never;paused?:never} |
  {selected?:never;onSelect?:never;rpm?:number;boost?:number;paused:boolean}
);

export function EngineView({profile,selected,onSelect,rpm=0,boost=0,paused=true}:Props){
  const {engine,secondEngine,identity}=useAppStore(s=>s.save);
  const parts=engine.parts;
  const [demo,toggle]=useState(false);
  const title=profile.layout+' • '+(profile.turboCount===2?'Biturbo':profile.turboCount?'Turbo':'Aspirado');
  const motion=benchMotion(selected?2400:rpm,profile.redlineRpm,boost,selected?!demo:paused);
  const section=<EngineSection profile={profile} motion={motion} focus={selected}/>;
  if(!selected)return <div className="engine-view engine-bench">
    {section}
    <div className="rev-strip" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} className={i<motion.lights?'lit':''}/>)}</div>
    <strong>{title}{rpm>0?' • '+rpm.toLocaleString('pt-BR')+' RPM':''}</strong>
  </div>;
  return <div className="engine-view engine-map">
    <div className="motor-views">
      <div><strong>{title}</strong>
        <EngineSchematic preview={engine} profile={profile} selected={selected} onSelect={onSelect}/>
      </div>
      <div><button className="motion-toggle" aria-pressed={demo} onClick={()=>toggle(!demo)}>
        {demo?'Ⅱ Pausar':'▶ Animar'} corte frontal
      </button>{section}</div>
    </div>
    <div className="motor-controls">
      {DEFAULT_ENGINE_SLOTS.map(slot=><button key={slot} aria-pressed={slot===selected}
        onClick={()=>onSelect(slot)}>{engineLabels[slot]}</button>)}
    </div>
    <strong>{getPartById(parts[selected].specId)?.name}</strong>
    <small>{[engine,secondEngine].map((e,i)=>'#'+identity.numbers[i]+' • '+wear(e.parts[selected])).join('  /  ')} de desgaste</small>
  </div>;
}
