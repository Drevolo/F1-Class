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
  const season = useAppStore((s) => s.save.season);
  const applyEnduranceWear = useAppStore((s) => s.applyEnduranceWear);
  const recordRaceResult = useAppStore((s) => s.recordRaceResult);
  const [trackId, setTrackId] = useState<string>(TRACKS[0]?.id ?? 'monza');
  const [result, setResult] = useState<RaceResult | null>(null);
  const [msg, setMsg] = useState('');

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const currentEntry = season.calendar.find((c) => c.round === season.round);
  const effectiveTrackId = currentEntry?.trackId ?? trackId;
  const track = useMemo(() => TRACKS.find((t) => t.id === effectiveTrackId) ?? TRACKS[0] as TrackData, [effectiveTrackId]);

  const onRun = () => {
    if (!track) return;
    const r = runRace(engine, specs, typedRules, track, seed + track.laps + season.round);
    setResult(r);
    setMsg('');
  };

  const onApply = () => { if (result) { applyEnduranceWear(result.finalParts); setMsg('Desgaste da corrida aplicado ao motor.'); } };

  const onRecord = () => {
    if (!result || !track) return;
    const res = recordRaceResult({ trackId: track.id, position: result.position, totalTimeSec: result.totalTimeSec, failed: result.failed });
    setMsg(res.message);
  };

  const last = result?.snapshots[result.snapshots.length - 1];
  const canRecord = !!result && !!currentEntry && !currentEntry.completed && currentEntry.trackId === track.id;

  return (
    <div className="screen-grid">
      <Panel title="Simulação de Corrida (Fase 4/5 MVP)">
        <label className="part-row" style={{ marginBottom: 12 }}>
          <span className="part-label">Circuito</span>
          <select className="select" value={effectiveTrackId} onChange={(e) => setTrackId(e.target.value)} disabled={!!currentEntry && !currentEntry.completed}>
            {TRACKS.map((t) => (
              <option key={t.id} value={t.id}>{t.name} — {t.country} ({t.laps} voltas)</option>
            ))}
          </select>
        </label>
        <div className="stats">
          <div className="stat"><span className="stat-k">Etapa</span><span className="stat-v">{currentEntry ? `#${currentEntry.round}` : 'Livre'}</span></div>
          <div className="stat"><span className="stat-k">Pista</span><span className="stat-v">{track?.name}</span></div>
          <div className="stat"><span className="stat-k">Temp. base</span><span className="stat-v">{track?.baseTempC}°C</span></div>
          <div className="stat"><span className="stat-k">Estresse</span><span className="stat-v">{Math.round((track?.stress ?? 0) * 100)}%</span></div>
        </div>
        <div className="actions">
          <button className="btn btn-primary" type="button" onClick={onRun}>Simular corrida</button>
          <button className="btn" type="button" onClick={onApply} disabled={!result}>Aplicar desgaste</button>
          <button className="btn" type="button" onClick={onRecord} disabled={!canRecord}>Registrar no campeonato</button>
        </div>
        {msg ? <p className="hint">{msg}</p> : <p className="hint">Simule, aplique desgaste e registre para avançar no calendário.</p>}
        {result && last ? (
          <div className="telemetry">
            <div className="telemetry-title">Telemetria (última volta)</div>
            <div className="stats stats-compact">
              <div className="stat"><span className="stat-k">Volta</span><span className="stat-v">{last.lap}/{result.totalLaps}</span></div>
              <div className="stat"><span className="stat-k">Tempo total</span><span className="stat-v">{formatTime(result.totalTimeSec)}</span></div>
              <div className="stat"><span className="stat-k">EGT</span><span className="stat-v">{last.egtC.toFixed(0)}°C</span></div>
              <div className="stat"><span className="stat-k">Knock</span><span className="stat-v">{(last.knock * 100).toFixed(0)}%</span></div>
            </div>
          </div>
        ) : null}
      </Panel>

      <div className="stack">
        <Panel title="Resultado">
          {!result ? <p className="muted">Nenhuma corrida simulada.</p> : (
            <div className="result">
              <div className={result.failed ? 'result-badge bad' : 'result-badge good'}>
                {result.failed ? `DNF — falha na volta ${result.completedLaps}/${result.totalLaps}` : `Bandeirada — P${result.position} (${formatTime(result.totalTimeSec)})`}
              </div>
              {result.failureReport ? (
                <div className="report"><div className="report-mode">{labelMode(result.failureReport.mode)}</div><p className="report-cause">{result.failureReport.cause}</p></div>
              ) : <p className="muted">Corrida concluída sem falha mecânica.</p>}
              <div className="wear-list">
                {Object.entries(result.finalParts).map(([slot, part]) => {
                  const spec = PARTS.find((p) => p.id === part.specId);
                  const dmg = part.damage;
                  const color = dmg >= 0.9 ? 'red' : dmg >= 0.7 ? 'amber' : 'green';
                  return <StatBar key={slot} label={spec?.name ?? slot} value={dmg} max={1} color={color} showValue={`${(dmg * 100).toFixed(1)}%`} />;
                })}
              </div>
              {result.failureReport && result.failureReport.warnings.length > 0 ? (
                <div className="warnings"><div className="warnings-title">Rádio / avisos</div><ul>{result.failureReport.warnings.slice(-8).map((w, i) => <li key={i}>{w}</li>)}</ul></div>
              ) : null}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function labelMode(mode: string): string {
  const map: Record<string, string> = { piston_melt: 'Pistão fundido', ring_break: 'Anel quebrado', head_gasket: 'Junta do cabeçote', valve_float: 'Flutuação de válvula', bearing_spin: 'Bronzina girada', turbo_overspeed: 'Turbo em overspeed', crank_bearing: 'Mancal do virabrequim', gearbox_clutch: 'Câmbio/embreagem' };
  return map[mode] ?? mode;
}

function formatTime(totalSec: number): string { const m = Math.floor(totalSec / 60); const s = totalSec - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; }
