import { useMemo, useState } from 'react';
import { Panel } from '@/ui/Panel';
import { StatBar } from '@/ui/StatBar';
import { useAppStore } from '@/game/state/store';
import { getInstalledSpecs } from '@/game/state/engine';
import { TRACKS, type TrackData } from '@/game/data/tracks';
import { runRace } from '@/game/sim';
import type { RaceResult } from '@/game/sim';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';
import { PARTS } from '@/game/data/parts';

const typedRules = rules as Rules;

export function RaceScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const seed = useAppStore((s) => s.save.seed);
  const applyEnduranceWear = useAppStore((s) => s.applyEnduranceWear);
  const [trackId, setTrackId] = useState<string>(TRACKS[0]?.id ?? 'monza');
  const [result, setResult] = useState<RaceResult | null>(null);

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const track = useMemo(() => TRACKS.find((t) => t.id === trackId) ?? TRACKS[0] as TrackData, [trackId]);

  const onRun = () => {
    if (!track) return;
    const r = runRace(engine, specs, typedRules, track, seed + track.laps);
    setResult(r);
  };

  const onApply = () => {
    if (result) applyEnduranceWear(result.finalParts);
  };

  const last = result?.snapshots[result.snapshots.length - 1];

  return (
    <div className="screen-grid">
      <Panel title="Simulação de Corrida (Fase 4 - MVP)">
        <label className="part-row" style={{ marginBottom: 12 }}>
          <span className="part-label">Circuito (1985)</span>
          <select className="select" value={trackId} onChange={(e) => setTrackId(e.target.value)}>
            {TRACKS.map((t) => (
              <option key={t.id} value={t.id}>{t.name} — {t.country} ({t.laps} voltas)</option>
            ))}
          </select>
        </label>
        <div className="stats">
          <div className="stat"><span className="stat-k">Pista</span><span className="stat-v">{track?.name}</span></div>
          <div className="stat"><span className="stat-k">Voltas</span><span className="stat-v">{track?.laps}</span></div>
          <div className="stat"><span className="stat-k">Temp. base</span><span className="stat-v">{track?.baseTempC}°C</span></div>
          <div className="stat"><span className="stat-k">Estresse</span><span className="stat-v">{Math.round((track?.stress ?? 0) * 100)}%</span></div>
        </div>
        <div className="actions">
          <button className="btn btn-primary" type="button" onClick={onRun}>Simular corrida</button>
          <button className="btn" type="button" onClick={onApply} disabled={!result}>Aplicar desgaste da corrida</button>
        </div>
        <p className="hint">A corrida usa o motor montado e o acerto atual. Falha é causal e gera relatório.</p>

        {result && last ? (
          <div className="telemetry">
            <div className="telemetry-title">Telemetria (última volta)</div>
            <div className="stats stats-compact">
              <div className="stat"><span className="stat-k">Volta</span><span className="stat-v">{last.lap}/{result.totalLaps}</span></div>
              <div className="stat"><span className="stat-k">Tempo total</span><span className="stat-v">{formatTime(result.totalTimeSec)}</span></div>
              <div className="stat"><span className="stat-k">EGT</span><span className="stat-v">{last.egtC.toFixed(0)}°C</span></div>
              <div className="stat"><span className="stat-k">Temp. motor</span><span className="stat-v">{last.tempC.toFixed(0)}°C</span></div>
              <div className="stat"><span className="stat-k">Knock</span><span className="stat-v">{(last.knock * 100).toFixed(0)}%</span></div>
              <div className="stat"><span className="stat-k">Óleo</span><span className="stat-v">{last.oilPressureBar.toFixed(2)} bar</span></div>
            </div>
          </div>
        ) : null}
      </Panel>

      <div className="stack">
        <Panel title="Resultado">
          {!result ? (
            <p className="muted">Nenhuma corrida simulada.</p>
          ) : (
            <div className="result">
              <div className={result.failed ? 'result-badge bad' : 'result-badge good'}>
                {result.failed ? `DNF — falha na volta ${result.completedLaps}/${result.totalLaps}` : `Bandeirada — P${result.position} (${formatTime(result.totalTimeSec)})`}
              </div>
              {result.failureReport ? (
                <div className="report">
                  <div className="report-mode">{labelMode(result.failureReport.mode)}</div>
                  <p className="report-cause">{result.failureReport.cause}</p>
                </div>
              ) : (
                <p className="muted">Corrida concluída sem falha mecânica. O desgaste foi aplicado ao resultado mostrado.</p>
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
                  <div className="warnings-title">Rádio / avisos</div>
                  <ul>
                    {result.failureReport.warnings.slice(-8).map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
        </Panel>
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

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
