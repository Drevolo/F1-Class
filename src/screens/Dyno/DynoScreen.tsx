import { useMemo, useState } from 'react';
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
const TRIMS = {
  race: { boostTarget: 2.8, afr: 12.8, advanceDeg: 28, redlineRpm: 11000 },
  quali: { boostTarget: 4.0, afr: 12.2, advanceDeg: 32, redlineRpm: 12000 },
} as const;

export function DynoScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const seed = useAppStore((s) => s.save.seed);
  const research = useAppStore((s) => s.save.research);
  const applyEnduranceWear = useAppStore((s) => s.applyEnduranceWear);
  const resetEngineWear = useAppStore((s) => s.resetEngineWear);
  const setTuning = useAppStore((s) => s.setTuning);
  const [result, setResult] = useState<EnduranceResult | null>(null);
  const [applied, setApplied] = useState(false);
  const [trim, setTrim] = useState<'race' | 'quali'>('race');

  const specs = useMemo(() => getEffectiveInstalledSpecs(engine, research), [engine, research]);
  const curve = useMemo(() => getDynoCurve(engine, specs, typedRules), [engine, specs]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const last = result?.snapshots[result.snapshots.length - 1];
  const boostNow = effectiveBoostAtRpm(engine.boostTarget, profile.boostCap, profile.redlineRpm, profile.redlineRpm, profile.aspiration);
  const lag = profile.aspiration === 'turbo' ? Math.max(0.1, 0.9 - (boostNow / Math.max(1, profile.boostCap)) * 0.7) : 0;
  const shortLabel = `${profile.layout} ${profile.aspiration === 'turbo' ? 'TURBO' : 'NA'}`;

  const powerPoints = curve.points.map((p) => ({ rpm: p.rpm, value: p.powerCv }));
  const boostPoints = curve.points.map((p) => ({
    rpm: p.rpm,
    value: effectiveBoostAtRpm(engine.boostTarget, profile.boostCap, p.rpm, profile.redlineRpm, profile.aspiration),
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
    setTrim(next);
    setTuning(TRIMS[next]);
  };

  return (
    <ScreenFrame
      eyebrow="AFINAÇÃO / BANCO DE PROVAS"
      title={`${profile.layout} ${profile.aspiration === 'turbo' ? 'turbo' : 'aspirado'} no dinamômetro`}
      tags={<Tag tone="red">LEITURA DE BANCADA</Tag>}
      footerLeft="F1 CLASS • DINAMÔMETRO • TELEMETRIA"
      footerRight="BANCO 03 / PRONTO"
    >
      <div className="split">
        <div className="stack tight">
          <Panel
            title={`BANCO 03 / ${shortLabel}`}
            right={<Tag tone="red">{shortLabel}</Tag>}
          >
            <div className="dyno-display">
              <div className="dyno-engine-slot">
                <EngineSchematic
                  profile={profile}
                  boostTarget={engine.boostTarget}
                  afr={engine.afr}
                  advanceDeg={engine.advanceDeg}
                  redlineRpm={profile.redlineRpm}
                  peakPowerCv={curve.peakPowerCv}
                />
              </div>
              <div className="dyno-gauge-group">
                <DynoGauge title="RPM x1000" value={(profile.redlineRpm / 1000).toFixed(1)} unit="rpm" ratio={0.82} />
                <DynoGauge title="BOOST" value={boostNow.toFixed(2)} unit="bar" ratio={boostNow / Math.max(1, profile.boostCap)} />
              </div>
            </div>
            <div className="dyno-live-strip">
              <div className="dyno-live"><span className="dyno-live-k">ÁGUA</span><span className="dyno-live-v green">{last ? `${last.tempC.toFixed(0)}°C` : '89°C'}</span></div>
              <div className="dyno-live"><span className="dyno-live-k">AR DE CARGA</span><span className="dyno-live-v gold">{last ? `${Math.min(120, last.tempC * 0.55 + 45).toFixed(0)}°C` : '93°C'}</span></div>
              <div className="dyno-live"><span className="dyno-live-k">POTÊNCIA</span><span className="dyno-live-v cream">{curve.peakPowerCv.toFixed(0)} CV</span></div>
            </div>
          </Panel>

          <div className="chart-grid">
            <Panel title="POTÊNCIA (cv) × RPM" right={<Tag tone="red">{shortLabel}</Tag>} bodyClassName="chart-body">
              <div className="plot-area"><DynoChart points={powerPoints} color="#D83A30" label="Potência por RPM" unit="cv" /></div>
            </Panel>
            <Panel title="BOOST (bar) NO SWEEP" right={<Tag tone="red">{shortLabel}</Tag>} bodyClassName="chart-body">
              <div className="plot-area"><DynoChart points={boostPoints} color="#536EAB" label="Boost por RPM" unit="bar" /></div>
            </Panel>
          </div>
        </div>

        <div className="stack">
          <Panel title="ACERTO DE PISTA" right={<Tag tone="red">{shortLabel}</Tag>}>
            <div className="trim-switch">
              <button type="button" className={`trim-opt${trim === 'race' ? ' active' : ''}`} onClick={() => applyTrim('race')}>RACE TRIM</button>
              <button type="button" className={`trim-opt${trim === 'quali' ? ' active' : ''}`} onClick={() => applyTrim('quali')}>QUALI TRIM</button>
            </div>
            <Slider label="Boost alvo" value={engine.boostTarget} min={0} max={5.5} step={0.1} unit="bar" onChange={(v) => setTuning({ boostTarget: v })} />
            <Slider label="Mistura AFR" value={engine.afr} min={11} max={14.5} step={0.1} onChange={(v) => setTuning({ afr: v })} />
            <div className="perf-summary">
              <div className="perf-cell"><span className="perf-k">POTÊNCIA</span><span className="perf-v gold">{curve.peakPowerCv.toFixed(0)}</span><span className="perf-u">CV</span></div>
              <div className="perf-cell"><span className="perf-k">TORQUE</span><span className="perf-v gold">{curve.peakTorqueNm.toFixed(0)}</span><span className="perf-u">NM</span></div>
              <div className="perf-cell"><span className="perf-k">LAG</span><span className="perf-v gold">{lag.toFixed(2)}</span><span className="perf-u">S</span></div>
            </div>
            <button className="btn btn-primary btn-block" type="button" onClick={runTest}>RODAR TESTE DE RESISTÊNCIA</button>
            <span className="hint">Simulação determinística • {LAPS} voltas • desgaste aplicado somente ao confirmar.</span>
          </Panel>

          <DynoResult result={result} applied={applied} onApply={applyWear} onReset={() => { resetEngineWear(); setApplied(false); }} />
        </div>
      </div>
    </ScreenFrame>
  );
}
