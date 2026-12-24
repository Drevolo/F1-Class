import type {CSSProperties} from 'react';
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

// Each callout ends on the corresponding part of the engine.
const anchors:Record<Slot,[number,number,number,number]>={
  ecu:[140,24,191,47], head:[140,72,251,76], radiator:[140,120,184,124],
  block:[140,168,250,167], crankshaft:[140,216,295,201],oilPump:[140,264,231,243],
  intake:[500,24,370,34], turbo:[500,84,447,85], pistons:[500,144,371,140],
  exhaust:[500,204,453,181], gearbox:[500,264,398,245],
};
type Props={profile:EngineProfile} & (
  {selected:Slot;onSelect:(key:Slot)=>void;rpm?:never;boost?:never;paused?:never} |
  {selected?:never;onSelect?:never;rpm?:number;boost?:number;paused:boolean}
);

function Wheel({x,y,r,fan=false}:{x:number;y:number;r:number;fan?:boolean}){
  return <g transform={`translate(${x} ${y})`}>
    <circle r={r} stroke="#0a1220" strokeWidth="5" fill="currentColor"/>
    <circle r={r-5} fill="#26354a"/>
    <g className={fan?'engine-fan':'engine-wheel'}>
      {[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`}
        d={`M-3 -3 L-6 ${7-r} H2 L4 -3Z`} fill={a===0?'#fff9de':'currentColor'}/>)}
    </g>
    <circle r="5" fill="#111c2c" stroke="currentColor" strokeWidth="3"/>
  </g>;
}

export function EngineView({profile,selected,onSelect,rpm=0,boost=0,paused=true}:Props){
  const {engine,secondEngine,identity}=useAppStore(s=>s.save);
  const parts=engine.parts;
  const motion=benchMotion(rpm,profile.redlineRpm,boost,paused);
  const variables={'--shake':motion.shake+'ms','--belt':motion.belt+'ms','--fan':motion.turbine+'ms'} as CSSProperties;
  const part=(slot:Slot,color='#a1b4c8')=>({
    className:'engine-part',color:selected===slot?'#ffcf48':color,
    onClick:onSelect?()=>onSelect(slot):undefined,
  });
  const banks=profile.layout==='L4'?1:2;
  const count=profile.cylinders/banks;
  const pipes=Array.from({length:count},(_,i)=>320+(i-(count-1)/2)*32);
  const turbo=profile.turboCount;
  const title=profile.layout+' • '+(turbo===2?'Biturbo':turbo?'Turbo':'Aspirado');
  const lights=parts.ecu.specId==='ecu-race'?'#86e7c4':'#ffbb50';
  return <div className={'engine-view '+(selected?'engine-map':'engine-bench')+(motion.running?' revving':'')} style={variables}>
    <div className="engine-plan">
      <svg viewBox={selected?'0 0 640 288':'132 0 376 288'} aria-hidden="true" strokeLinejoin="round">
        <path d="M150 272H490" stroke="#10182a" strokeWidth="8" strokeLinecap="round"/>
        <g className="engine-body">
          <g fill="none" strokeWidth="9" stroke="#758ca6">
            <path d="M195 112V89H263 M194 183V218H253 M242 223V254H300 M190 47H221V72H252"/>
            <path d="M347 42H403V85H442 M442 101V120H393"/>
          </g>
          <g {...part('exhaust',parts.exhaust.specId==='exhaust-race'?'#ef9457':'#b7907e')}>
            {['M390 112H408Q428 112 428 157','M393 131H413L427 156','M395 150H418L428 157','M428 155V181H466'].map(d=>
              <g key={d} fill="none"><path d={d} stroke="#101927" strokeWidth="15"/><path d={d} stroke="currentColor" strokeWidth="9"/></g>)}
            <path d="M445 169H470V193H445Z" stroke="#101927" strokeWidth="4" fill="currentColor"/>
            <path d="M464 174V188" stroke="#1b263c" strokeWidth="6"/>
          </g>
          <g {...part('radiator')}>
            <rect x="162" y="96" width="46" height="103" rx="5" fill="currentColor" stroke="#101928" strokeWidth="5"/>
            <rect x="169" y="107" width="32" height="81" fill="#1b364c"/>
            {Array.from({length:13},(_,i)=><rect key={i} x="171" y={109+i*6} width="28" height="3" fill={parts.radiator.specId==='radiator-race'?'#81dbdc':'currentColor'}/>)}
            <path d="M176 104V191M195 104V191" stroke="#0c2136" opacity=".6" strokeWidth="3"/>
          </g>
          <g {...part('ecu')}>
            <rect x="163" y="30" width="51" height="33" rx="4" stroke="#0c1524" strokeWidth="4" fill="currentColor"/>
            <rect x="169" y="36" width="39" height="20" fill="#152235"/>
            {[0,1,2,3].map(i=><rect key={i} x={173+i*9} y="41" width="5" height="10" fill={lights} className={i===3?'engine-led':''}/>)}
          </g>
          <g {...part('intake')}>
            {pipes.map(x=><path key={x} d={`M${x-9} 60v-24h18v24`} stroke="#111a29" strokeWidth="4" fill="currentColor"/>)}
            <path d="M253 39V26H269V16H371V24H386V41H253Z" stroke="#101927" strokeWidth="5" fill="currentColor"/>
            <path d="M276 22H352" stroke="#fff6df" strokeWidth="4"/>
            <path d="M269 34H359" stroke="#50647f" strokeWidth="5" strokeDasharray={profile.induction==='carbs'?'16 6':'5 5'}/>
          </g>
          <g {...part('block','#667f9e')}>
            <path d="M228 86H410V155L388 190V224H258V205H243V179H228Z" fill="currentColor" stroke="#0c1523" strokeWidth="6"/>
            <path d="M238 104H400V156L386 178H258L238 152Z" fill="#19283c"/>
            <path d="M241 101V150L260 173" fill="none" stroke="#e7f4fa" strokeWidth="4"/>
            <path d="M270 216H379V187H397" fill="none" stroke="#1c2e44" strokeWidth="7"/>
          </g>
          <g {...part('pistons',parts.pistons.specId==='pistons-race'?'#f4c692':'#cfdae6')}>
            {Array.from({length:profile.cylinders},(_,i)=>{
              const spacing=138/profile.cylinders;
              return <g key={i} transform={`translate(${251+spacing*(i+.5)} 111)`}>
                <rect x={-spacing*.39} width={spacing*.78} height="42" rx="3" fill="currentColor"/>
                <path d={`M${-spacing*.39} 9h${spacing*.78}M0 35v16`} stroke="#536d88" strokeWidth="5"/>
                <rect x="-3" y="24" width="6" height="6" fill="#1a2d40"/>
              </g>;
            })}
          </g>
          <g {...part('head',identity.color)}>
            <path d="M226 63H240V55H398V63H412V94H226Z" fill="currentColor" stroke="#0d1725" strokeWidth="5"/>
            <path d="M241 66H391" stroke="#fff8e6" opacity=".6" strokeWidth="4"/>
            <path d="M239 86H401" stroke="#0f1c30" opacity=".5" strokeWidth="6"/>
            <rect x="292" y="58" width="56" height="32" fill="#172438"/>
            <text x="320" y="81" fill="#fff9e9" textAnchor="middle" fontSize="22" fontWeight="900">{profile.layout}</text>
            {[240,399].map(x=><rect key={x} x={x-3} y="73" width="6" height="6" fill="#e3effa"/>)}
          </g>
          <g {...part('turbo')}>
            {turbo?<><Wheel x={447} y={85} r={28} fan/>{turbo===2&&<Wheel x={411} y={42} r={19} fan/>}</>:
            <g><rect x="423" y="63" width="46" height="44" stroke="currentColor" strokeWidth="4" strokeDasharray="5 4" fill="#162033"/>
              <text x="446" y="91" fill="currentColor" fontSize="17" textAnchor="middle">NA</text></g>}
          </g>
          <g {...part('gearbox')}>
            <path d="M320 222H395L407 235H433V255H408L395 266H320Z" fill="currentColor" stroke="#111a29" strokeWidth="5"/>
            <path d="M333 226V261M345 226V261M357 226V261M369 226V261" stroke="#455770" strokeWidth="6"/>
            <text x="390" y="252" fill="#1b263c" fontSize="20" fontWeight="900" textAnchor="middle">{parts.gearbox.specId.endsWith('6')?6:5}</text>
          </g>
          <g {...part('oilPump',parts.oilPump.specId==='oil-dry'?'#6ac9c1':'#d99058')}>
            <rect x="209" y="225" width="48" height="35" fill="currentColor" stroke="#0b1627" strokeWidth="5" rx="5"/>
            <path d="M233 232l7 11a7 7 0 1 1-14 0Z" fill="#18283f"/>
          </g>
          <g {...part('crankshaft')}>
            <path d="M286 179L362 178Q395 199 359 217L295 232Z" fill="#152336" stroke="currentColor" strokeWidth="5"/>
            <Wheel x={294} y={205} r={30}/><Wheel x={359} y={198} r={19}/>
          </g>
        </g>
        {motion.running&&<g className="engine-puff" fill="#cfebff">
          <path d="M469 178h8v-5h8v5h5v7h-9v4h-7v-5h-5Z"/>
          <rect x="489" y="165" width="5" height="5"/>
        </g>}
        {selected&&DEFAULT_ENGINE_SLOTS.map(slot=>{
          const [x,y,endX,endY]=anchors[slot],active=selected===slot;
          return <path className="engine-link" key={slot} d={`M${x} ${y}H${x<320?x+13:x-13}L${endX} ${endY}`}
            fill="none" pointerEvents="none" stroke={active?'#ffcf48':'#9eb4cc'} strokeWidth={active?3:1.5}/>;
        })}
      </svg>
      {onSelect&&DEFAULT_ENGINE_SLOTS.map(slot=>{
        const [x,y]=anchors[slot];
        return <button key={slot} style={{left:x<320?'0':'78.125%',top:y/2.88+'%'}}
          aria-pressed={slot===selected} onClick={()=>onSelect(slot)}>{engineLabels[slot]}</button>;
      })}
    </div>
    {selected?<><strong>{getPartById(parts[selected].specId)?.name}</strong>
      <small>{[engine,secondEngine].map((e,i)=>'#'+identity.numbers[i]+' • '+wear(e.parts[selected])).join('  /  ')} de desgaste</small></>:
      <><div className="rev-strip" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} className={i<motion.lights?'lit':''}/>)}</div>
      <strong>{title}{rpm>0?' • '+rpm.toLocaleString('pt-BR')+' RPM':''}</strong></>}
  </div>;
}
