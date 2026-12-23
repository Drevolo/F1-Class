import type {StructureSlot} from '@/game/types/part';
import {useAppStore} from '@/game/state/store';
import {getPartById} from '@/game/data/parts';
import './structure.css';

const zones = [
  {id:'suspension', label:'Suspensão', line:'M88 28 L88 39 144 81'},
  {id:'chassis', label:'Chassi', line:'M410 28 L410 37 291 88'},
  {id:'brakes', label:'Freios', line:'M88 200 L88 188 120 165'},
  {id:'aero', label:'Aerodinâmica', line:'M410 200 L410 190 459 163'},
] as const;

type Props={selected:StructureSlot;onSelect:(slot:StructureSlot)=>void};

export function StructureView({selected,onSelect}:Props){
  const {structure,identity}=useAppStore(s=>s.save);
  const {chassis,suspension,brakes,aero}=structure.parts;
  const tubes=chassis.specId==='chassis-tub-steel';
  const carbon=chassis.specId==='chassis-carbon';
  const flapCount=({'aero-basic':2,'aero-lowdrag':1,'aero-active':3,'aero-downforce':4,'aero-diffuser':2} as Record<string,number>)[aero.specId]??2;
  const tone=(key:StructureSlot)=>key===selected?'#ffcf48':'#91a9c2';
  const area=(key:StructureSlot)=>({
    onClick:()=>onSelect(key),className:'structure-part',color:tone(key),
  });
  return <div className="structure-view">
    <div className="structure-plan">
      <svg viewBox="0 0 500 228" aria-hidden="true" strokeLinejoin="round">
        <path d="M8 114H492 M120 33V195 M387 33V195" stroke="#90b2ca" strokeDasharray="6 5" opacity=".36"/>
        <g stroke="#101725" strokeWidth="3" fill="#32435b">
          <path d="M174 71H326L375 94H449V134H375L326 157H174Z"/>
          <path d="M287 88H359L428 104V124L359 140H287Z" fill="#53677e"/>
          {[-1,1].map(sign=><g key={sign} transform={'translate(0 114) scale(1 '+sign+')'}>
            <path d="M178 19H293L327 31 340 46H178Z" fill={identity.color}/>
            <path d="M184 24H277L306 36H184Z" fill="#152034"/>
            {Array.from({length:10},(_,i)=><path key={i} d={'M'+(191+i*9)+' 25l-4 10'} stroke="#74889b" strokeWidth="3"/>)}
            <path d="M298 6H356L370 17H298Z" fill="#253249"/>
            {[307,319,331,343].map(x=><path key={x} d={'M'+x+' 7v10'} stroke="#99a9b7" strokeWidth="6"/>)}
          </g>)}
        </g>
        {[-1,1].map(sign=>[120,387].map(x=>
          <g key={x*sign} transform={'translate('+x+' 114) scale('+(x===120?1:-1)+' '+sign+')'}>
            <g {...area('suspension')}>
              <path d="M-32 10L0 50 42 12M-25 10L0 44 32 12" stroke="#080f1a" strokeWidth="8" fill="none"/>
              <path d="M-32 10L0 50 42 12M-25 10L0 44 32 12" stroke="currentColor" strokeWidth="3" fill="none"/>
              <path d="M0 46L22 13" stroke="currentColor" strokeWidth="6"/>
              <path d="M4 34l11 6-6-12 11 6-6-12 11 6" fill="none" stroke={suspension.specId==='susp-active'?'#6bf0cb':'#ec6946'} strokeWidth="3"/>
            </g>
            <g fill="#111824" stroke="#070e18" strokeWidth="3">
              <rect x="-31" y="56" width="62" height={x===120?26:32} rx="6"/>
              <path d="M-25 61H24 M-25 76H24" stroke="#364151"/>
              <path d="M-22 62H13" stroke="#606977"/>
            </g>
            <g {...area('brakes')}>
              <rect x="-19" y="48" width="38" height="10" fill="currentColor" stroke="#0d1623" strokeWidth="2"/>
              <circle cy="51" r="10" fill={brakes.specId==='brakes-carbon'?'#273041':'#58677a'} stroke="currentColor" strokeWidth="4"/>
              <circle cy="51" r="4" fill="#111b29"/>
              <path d="M-12 44h6v13h-6Z" fill="#f25b40"/>
              {brakes.specId==='brakes-vent'&&<path d="M-3 44h7M-3 58h7" stroke="#102039" strokeWidth="3"/>}
            </g>
          </g>))}
        <g {...area('chassis')}>
          <path d="M41 107L172 97 211 85H289L308 96V132L289 143H211L172 131 41 121Z"
            fill={carbon?'#172335':'#45566b'} stroke="currentColor" strokeWidth="4"/>
          {tubes&&<path d="M77 106L111 123 143 101 178 131 211 86M77 122L111 103 143 128 178 98 211 142" stroke="currentColor" strokeWidth="3" fill="none"/>}
          <path d="M179 99L211 87H285L298 95H211Z M179 129L211 141H285L298 133H211Z" fill={identity.color}/>
          <path d="M195 109L216 96H272L289 106V122L272 132H216L195 119Z" stroke="currentColor" strokeWidth="3" fill="#101928"/>
          <path d="M238 99H270V129H238L247 121V107Z" fill="#45536a"/>
          <path d="M225 103V125M220 114H232" stroke="#c9d5dc" strokeWidth="4"/>
          <rect x="276" y="96" width="8" height="36" fill="currentColor"/>
          {chassis.specId==='chassis-honeycomb'&&<path d="M85 114H175" stroke="currentColor" strokeDasharray="4 3" strokeWidth="9"/>}
        </g>
        <g {...area('aero')}>
          {aero.specId==='aero-diffuser'&&[88,101,127,140].map(y=><path key={y} d={'M366 114L439 '+y} stroke="currentColor" strokeWidth="4"/>)}
          {[37,458].map(x=><g key={x} transform={'translate('+x+' 114)'}>
            <rect x="-18" y="-57" width="36" height="114" fill={identity.color} stroke="#101928" strokeWidth="3"/>
            {Array.from({length:flapCount},(_,i)=><rect key={i} x={-14+i*8} y="-53" height="106" width="5" fill="currentColor"/>)}
            <path d="M-22 -57H23M-22 57H23" stroke="currentColor" strokeWidth="7"/>
            <rect x="-17" y="-12" width="34" height="24" fill="#142033"/>
            <text textAnchor="middle" y="6" fill="#fff" fontSize="16" fontWeight="900">{x===37?identity.numbers[0]:identity.numbers[1]}</text>
          </g>)}
        </g>
        {zones.map(z=><path key={z.id} d={z.line} stroke={tone(z.id)} strokeWidth={selected===z.id?2.5:1.5} fill="none" pointerEvents="none"/>)}
      </svg>
      {zones.map(z=><button key={z.id} aria-pressed={z.id===selected} onClick={()=>onSelect(z.id)}>{z.label}</button>)}
    </div>
    <strong>{getPartById(structure.parts[selected].specId)?.name}</strong>
  </div>;
}
