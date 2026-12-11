import { useMemo, useState } from 'react';
import { Panel } from '@/ui/Panel';
import { StatBar } from '@/ui/StatBar';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { DynoChart } from './DynoChart';
import { EngineSchematic } from './EngineSchematic';
import { useAppStore } from '@/game/state/store';
import { getInstalledSpecs } from '@/game/state/engine';
import { getDynoCurve, runEnduranceTest } from '@/game/sim';
import { getEngineProfile } from '@/game/sim/engineProfile';
import type { EnduranceResult } from '@/game/sim';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';
import { PARTS } from '@/game/data/parts';

const typedRules = rules as Rules;

export function DynoScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const seed = useAppStore((s) => s.save.seed);
  const applyEnduranceWear = useAppStore((s) => s.applyEnduranceWear);
  const resetEngineWear = useAppStore((s) => s.resetEngineWear);
  const [laps, setLaps] = useState(100);
  const [result, setResult] = useState<EnduranceResult | null>(null);

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const curve = useMemo(() => getDynoCurve(engine, specs, typedRules), [engine, specs]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);

  const runTest = () => {
    const r = runEnduranceTest(engine, specs, typedRules, seed, laps);
    setResult(r);
  };

  const applyWear = () => {
    if (result) applyEnduranceWear(result.finalParts);
  };

  return (
    <div>
      <ScreenHeader
        eyebrow="BANCADA 02 / TESTES"
        title="Dinamômetro & Resistência"
        right={<>
          <span className="page-tag navy">{profile.label}</span>
          <span className="page-tag">{profile.redlineRpm} RPM</span>
        </>}
      />
      <div className="screen-grid">
        <Panel title="Curva de Potência / Torque" right={<span className="muted">Pico: {curve.peakPowerCv.toFixed(0)} cv / {curve.peakTorqueNm.toFixed(0)} Nm</span>}>
          <DynoChart curve={curve} />
          <div className="engine-profile-strip">
            <span className="profile-tag"><strong>Motor</strong>{profile.label}</span>
            <span className="profile-tag"><strong>Layout</strong>{profile.layout} / {profile.cylinders} cil.</span>
            <span className="profile-tag"><strong>Aspiração</strong>{profile.aspiration === 'turbo' ? `Turbo x${profile.turboCount}` : 'Aspirado NA'}</span>
            <span className="profile-tag"><strong>Redline real</strong>{profile.redlineRpm} rpm</span>
            <span className={`profile-tag ${profile.aspiration === 'turbo' ? 'hot' : 'good'}`}><strong>Boost cap</strong>{profile.boostCap.toFixed(1)} bar</span>
          </div>
          <div className="stats stats-compact">
            <div className="stat"><span className="stat-k">Pico potência</span><span className="stat-v">{curve.peakPowerCv.toFixed(1)} cv</span></div>
            <div className="stat"><span className="stat-k">Pico torque</span><span className="stat-v">{curve.peakTorqueNm.toFixed(1)} Nm</span></div>
            <div className="stat"><span className="stat-k">Redline (efetiva)</span><span className="stat-v">{profile.redlineRpm} rpm</span></div>
            <div className="stat"><span className="stat-k">AFR / Avanço</span><span className="stat-v">{engine.afr.toFixed(1)} / {engine.advanceDeg.toFixed(0)}°</span></div>
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Motor / Configuração (visual)">
            <EngineSchematic
              profile={profile}
              boostTarget={engine.boostTarget}
              afr={engine.afr}
              advanceDeg={engine.advanceDeg}
              redlineRpm={profile.redlineRpm}
              peakPowerCv={curve.peakPowerCv}
            />
            <p className="hint" style={{ marginTop: 8 }}>
              O esquema muda conforme o conjunto: layout/bloco, admissão, turbo(s), boost e ajuste. Use a Oficina para trocar peças.
            </p>
          </Panel>

          <Panel title="Teste de Resistência (Dinamômetro)">
            <p className="hint">Simula voltas em carga máxima na configuração atual. O desgaste é real e determinístico.</p>
            <label className="slider">
              <div className="slider-row">
                <span className="slider-label">Voltas do teste</span>
                <span className="slider-value">{laps}</span>
              </div>
              <input className="slider-input" type="range" min={10} max={300} step={10} value={laps} onChange={(e) => setLaps(Number(e.target.value))} />
            </label>
            <div className="actions">
              <button className="btn btn-primary" type="button" onClick={runTest}>Rodar teste</button>
              <button className="btn" type="button" onClick={applyWear} disabled={!result}>Aplicar desgaste ao motor</button>
              <button className="btn" type="button" onClick={resetEngineWear}>Zerar desgaste</button>
            </div>
          </Panel>

          <Panel title="Resultado">
            {!result ? (
              <p className="muted">Nenhum teste executado ainda.</p>
            ) : (
              <div className="result">
                <div className={result.failed ? 'result-badge bad' : 'result-badge good'}>
                  {result.failed ? `FALHA na volta ${result.completedLaps}` : `Sem falha em ${result.completedLaps} voltas`}
                </div>
                {result.failureReport ? (
                  <div className="report">
                    <div className="report-mode">{labelMode(result.failureReport.mode)}</div>
                    <p className="report-cause">{result.failureReport.cause}</p>
                  </div>
                ) : (
                  <p className="muted">Configuração aguentou o teste. Verifique o desgaste acumulado.</p>
                )}
                <div className="wear-list">
                  {Object.entries(result.finalParts).map(([slot, part]) => {
                    const spec = PARTS.find((p) => p.id === part.specId);
                    const dmg = part.damage;
                    const color = dmg >= 0.9 ? 'red' : dmg >= 0.7 ? 'amber' : 'green';
                    return <StatBar key={slot} label={spec?.name ?? slot} value={dmg} max={1} color={color} showValue={`${(dmg * 100).toFixed(1)}%`} />;
                  })}
                </div>
                {result.failureReport && result.failureReport.warnings.length > 0 ? (
                  <div className="warnings">
                    <div className="warnings-title">Avisos antes da falha</div>
                    <ul>
                      {result.failureReport.warnings.slice(-6).map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function labelMode(mode: string): string {
  const map: Record<string, string> = {
    piston_melt: 'Pistão fundido',
    ring_break: 'Anel quebrado',
    head_gasket: 'Junta do cabeçote',
    valve_float: 'Flutuação de válvula',
    bearing_spin: 'Bronzina girada',
    turbo_overspeed: 'Turbo em overspeed',
    crank_bearing: 'Mancal do virabrequim',
    gearbox_clutch: 'Câmbio/embreagem',
  };
  return map[mode] ?? mode;
}
