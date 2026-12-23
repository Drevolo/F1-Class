import {getHandling} from '@/game/sim/handling';
import {tractionCapacity} from '@/game/sim/stress';
import {trims,feedback} from '@/game/sim/calibration';
import {volume,useLevels} from '@/audio/mix';
import {selected} from '@/game/state/store';
import {startMotor} from './audio';
import {useRef} from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { Slider } from '@/ui/Slider';
import { DynoChart } from './DynoChart';
import { DynoGauge } from './DynoGauge';
import { DynoResult } from './DynoResult';
import { EngineSchematic } from './EngineSchematic';
import { useAppStore } from '@/game/state/store';
import { getEffectiveInstalledSpecs } from '@/game/state/engine';
import { getDynoCurve, getEngineProfile, runEnduranceTest } from '@/game/sim';
import { effectiveBoostAtRpm } from '@/game/sim/engineProfile';
import type { EnduranceResult } from '@/game/sim';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';

const typedRules = rules as Rules;
const LAPS = 100;
export function DynoScreen() {
  const engine=useAppStore(selected);
  const car='engine';
  const readings=useAppStore(s=>s.save.readings);
  const audio=useRef<ReturnType<typeof startMotor>>();
  const level=useLevels(s=>s.motor);
  const sound=level>0;
  const previousLevel=useRef(72);
  function toggle(enable:boolean){if(level)previousLevel.current=level;volume('motor',enable?previousLevel.current:0)}
  const [paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [audioError,warn]=useState(false);
  const stop=()=>{audio.current?.stop();audio.current=undefined};
  useEffect(()=>()=>stop(),[]);
  const seed = useAppStore((s) => s.save.seed);
  const research = useAppStore((s) => s.save.research);
  const structure = useAppStore((s) => s.save.structure);
  const handling=useMemo(()=>getHandling(structure,research),[structure,research]);
  const applyEnduranceWear = useAppStore((s) => s.applyEnduranceWear);

  const tune = useAppStore((s) => s.setTuning);
  const setTuning = (patch:Parameters<typeof tune>[0]) => {
    stop();sweep(null);setResult(null); setApplied(false); tune(patch);
  };
  const [result, setResult] = useState<EnduranceResult | null>(null);
  const [applied, setApplied] = useState(false);
  const [step, sweep]=useState<number|null>(null);

  const specs = useMemo(() => getEffectiveInstalledSpecs(engine, research), [engine, research]);
  const curve = useMemo(() => getDynoCurve(engine, specs, typedRules), [engine, specs]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const TRIMS=trims(profile,specs);
  const trim = (['race','quali'] as const).find(key=>Object.entries(TRIMS[key]).every(([k,v])=>engine[k as keyof typeof TRIMS.race]===v));
  const last = result?.snapshots[result.snapshots.length - 1];
  const point=step===null?undefined:curve.points[step];
  const signature=JSON.stringify([2,engine,specs]);
  const measured=readings?.[car]===signature;
  const busy=step!==null;
  const broken=Object.values(engine.parts).some(p=>p.damage>=1-p.hiddenTolerance);
  const ready=measured&&!busy;
  function launch(){
    if(busy){stop();sweep(null);return}
    setResult(null);setApplied(false);warn(false);
    try{audio.current=startMotor(profile)}catch{warn(true)}
    sweep(0);
  }
  useEffect(()=>{
    if(step===null||!point)return;
    audio.current?.rev(point.rpm,effectiveBoostAtRpm(engine.boostTarget,profile.boostCap,point.rpm,profile.fullBoostRpm,profile.aspiration));
    const timer=setTimeout(()=>{
      if(step+1<curve.points.length)sweep(step+1);
      else {
        stop();sweep(null);
        useAppStore.setState(({save})=>({save:{...save,readings:{...save.readings,[car]:signature}}}));
      }
    },120);
    return ()=>clearTimeout(timer);
  },[step,curve,point,signature,car]);
  const rpm=point?.rpm ?? profile.redlineRpm;
  const boostNow = effectiveBoostAtRpm(engine.boostTarget, profile.boostCap, rpm, profile.fullBoostRpm, profile.aspiration);
  const best=curve.points.find(p=>p.powerCv===curve.peakPowerCv)!;
  const shortLabel = `${profile.layout} ${profile.aspiration === 'turbo' ? 'TURBO' : 'NA'}`;

  const powerPoints = curve.points.map((p) => ({ rpm: p.rpm, value: p.powerCv }));
  const boostPoints = curve.points.map((p) => ({
    rpm: p.rpm,
    value: effectiveBoostAtRpm(engine.boostTarget, profile.boostCap, p.rpm, profile.fullBoostRpm, profile.aspiration),
  }));

  const runTest = () => {
    setResult(runEnduranceTest(engine, specs, typedRules, seed, LAPS));
    setApplied(false);
  };
  const applyWear = () => {
    if (!result) return;
    applyEnduranceWear(result.finalParts);
    setApplied(true);
  };
  const applyTrim = (next: 'race' | 'quali') => {

    setTuning(TRIMS[next]);
  };

  return (
    <ScreenFrame
      eyebrow="AFINAÇÃO / BANCO DE PROVAS"
      title="Dinamômetro"
      tags={<Tag tone="red">{busy?'EM TESTE':measured?'MEDIDO':'AGUARDANDO PASSADA'}</Tag>}
      footerLeft="F1 CLASS • DINAMÔMETRO • TELEMETRIA"
      footerRight={busy?'BANCO 03 / EM TESTE':'BANCO 03 / PRONTO'}
    >
      <div className="split">
        <div className="stack tight">
          <Panel
            title={`BANCO 03 / ${shortLabel}`}
            right={<button className="chip" aria-pressed={!paused} onClick={()=>setPaused(!paused)}>
              {paused?'Ativar animação':'Desativar animação'}
            </button>}
          >
            <div className="dyno-display">
              <div className={"dyno-engine-slot "+(busy?"hot":"")} style={busy?{backgroundImage:'radial-gradient(#ec57183b, transparent 68%)',backgroundSize:'cover'}:undefined}>
                <EngineSchematic profile={profile} rpm={point?.rpm} boost={boostNow} paused={paused}/>
              </div>
              {!ready&&!busy?<div className="empty-dyno"><b>{broken?'Motor avariado':'Sem medição'}</b><p>{broken?'Revise o carro na garagem.':'Faça uma passada para liberar a telemetria e as curvas.'}</p></div>:
              <div className="dyno-gauge-group">
                <DynoGauge title="RPM x1000" value={(rpm / 1000).toFixed(1)} unit="rpm" ratio={rpm/13000} />
                <DynoGauge title="BOOST" value={boostNow.toFixed(2)} unit="bar" ratio={boostNow / 5.5} />
              </div>}
            </div>
            {(ready||busy)&&<div className="dyno-live-strip">
              <div className="dyno-live"><span className="dyno-live-k">BLOCO • TESTE</span><span className="dyno-live-v green">{last ? `${last.tempC.toFixed(0)}°C` : '—'}</span></div>
              <div className="dyno-live"><span className="dyno-live-k">EGT • TESTE</span><span className="dyno-live-v gold">{last ? `${last.egtC.toFixed(0)}°C` : '—'}</span></div>
              <div className="dyno-live"><span className="dyno-live-k">POTÊNCIA</span><span className="dyno-live-v cream">{(point?.powerCv??curve.peakPowerCv).toFixed(0)} CV</span></div>
            </div>}
          </Panel>

          {ready&&<div className="chart-grid">
            <Panel title="POTÊNCIA (cv) × RPM" right={<Tag tone="red">{shortLabel}</Tag>} bodyClassName="chart-body">
              <div className="plot-area"><DynoChart points={powerPoints} color="#D83A30" label="Potência por RPM" unit="cv" /></div>
            </Panel>
            <Panel title={profile.aspiration==='turbo'?'PRESSÃO (bar) × RPM':'TORQUE (Nm) × RPM'} right={<Tag tone="red">{shortLabel}</Tag>} bodyClassName="chart-body">
              <div className="plot-area"><DynoChart points={profile.aspiration==='turbo'?boostPoints:curve.points.map(p=>({rpm:p.rpm,value:p.torqueNm}))} color="#536EAB" label={profile.aspiration==='turbo'?'Pressão':'Torque'} unit={profile.aspiration==='turbo'?'bar':'Nm'} /></div>
            </Panel>
          </div>}
        </div>

        <div className="stack">
          <Panel title="ACERTO / MOTOR" right={<Tag tone="red">{shortLabel}</Tag>}>
            <button className="btn btn-primary btn-block" disabled={broken} onClick={launch}>{busy?'Interromper passada':'Fazer passada de potência'}</button>
            <button className="chip" disabled={busy} aria-pressed={sound} onClick={()=>toggle(!sound)}>Som do motor • {sound?'ligado':'desligado'}</button>
            {audioError&&<p>Áudio indisponível neste navegador.</p>}
            {busy&&<progress value={step+1} max={curve.points.length}/>}
            <fieldset disabled={busy} className="tuning">
            <div className="trim-switch">
              <button type="button" className={`trim-opt${trim === 'race' ? ' active' : ''}`} onClick={() => applyTrim('race')}>Corrida</button>
              <button type="button" className={`trim-opt${trim === 'quali' ? ' active' : ''}`} onClick={() => applyTrim('quali')}>Classificação</button>
            </div>
            {profile.aspiration==='turbo'?<Slider label="Boost alvo" value={Math.min(engine.boostTarget,profile.boostCap)} min={0} max={profile.boostCap} step={0.1} unit="bar" onChange={(v) => setTuning({ boostTarget: v })} />:<b>V8 aspirado • sem turbo</b>}
            <Slider label="Mistura AFR" value={engine.afr} min={11} max={14.5} step={0.1} onChange={(v) => setTuning({ afr: v })} />
            <Slider label="Avanço" value={engine.advanceDeg} min={14} max={40} step={1} unit="°" onChange={v=>setTuning({advanceDeg:v})}/>
            <Slider label="Corte de giro" value={profile.redlineRpm} min={7000} max={profile.hardwareRpm} step={100} unit="rpm" onChange={v=>setTuning({redlineRpm:v})}/>
            <small>{profile.cylinders} cilindros • {profile.displacementL*1000/profile.cylinders} cm³ por cilindro • Limite de {profile.hardwareRpm} rpm ({specs.find(s=>s.rpmLimit===profile.hardwareRpm)?.name??'motor'})</small>
            </fieldset>
            {ready&&<div className="bench-report">
              <strong>Tração estimada • {Math.round(tractionCapacity(structure,handling))} cv</strong>
              <p>{feedback(engine,profile,specs,curve.peakPowerCv,structure,handling)}</p>
            </div>}
            {ready&&<div className="perf-summary">
              <div className="perf-cell"><span className="perf-k">POTÊNCIA</span><span className="perf-v gold">{curve.peakPowerCv.toFixed(0)}</span><span className="perf-u">CV</span></div>
              <div className="perf-cell"><span className="perf-k">TORQUE</span><span className="perf-v gold">{curve.peakTorqueNm.toFixed(0)}</span><span className="perf-u">NM</span></div>
              <div className="perf-cell"><span className="perf-k">PICO</span><span className="perf-v gold">{best.rpm}</span><span className="perf-u">RPM</span></div>
            </div>}
            <button className="btn btn-primary btn-block" disabled={!ready||broken} type="button" onClick={runTest}>RODAR TESTE DE RESISTÊNCIA</button>
            <span className="hint">Simulação determinística • {LAPS} voltas • confirmar aplica o desgaste aos dois carros.</span>
          </Panel>

          {result&&<DynoResult result={result} applied={applied} onApply={applyWear} onReset={() => { useAppStore.getState().setScreen('garage'); }} />}
        </div>
      </div>
    </ScreenFrame>
  );
}
