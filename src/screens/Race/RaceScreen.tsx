import { useMemo, useState } from 'react';
import { Panel } from '@/ui/Panel';
import { StatBar } from '@/ui/StatBar';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useAppStore } from '@/game/state/store';
import { getInstalledSpecs } from '@/game/state/engine';
import { TRACKS, type TrackData } from '@/game/data/tracks';
import { runRace, getEngineProfile } from '@/game/sim';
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
  const [viewLap, setViewLap] = useState<number>(0);

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const currentEntry = season.calendar.find((c) => c.round === season.round);
  const effectiveTrackId = currentEntry?.trackId ?? trackId;
  const track = useMemo(() => TRACKS.find((t) => t.id === effectiveTrackId) ?? TRACKS[0] as TrackData, [effectiveTrackId]);

  const onRun = () => {
    if (!track) return;
    const r = runRace(engine, specs, typedRules, track, seed + track.laps + season.round);
    setResult(r);
    setViewLap(r.snapshots.length);
    setMsg('');
  };

  const onApply = () => { if (result) { applyEnduranceWear(result.finalParts); setMsg('Desgaste da corrida aplicado ao motor.'); } };
  const onRecord = () => {
    if (!result || !track) return;
    const res = recordRaceResult({ trackId: track.id, position: result.position, totalTimeSec: result.totalTimeSec, failed: result.failed });
    setMsg(res.message);
  };

  const shown = result ? (result.snapshots[Math.max(0, Math.min(viewLap - 1, result.snapshots.length - 1))] ?? null) : null;
  const last = result?.snapshots[result.snapshots.length - 1] ?? null;
  const canRecord = !!result && !!currentEntry && !currentEntry.completed && currentEntry.trackId === track.id;
  const maxDmg = shown?.maxDamage ?? 0;
  const statusColor = result?.failed ? 'bad' : maxDmg > 0.8 ? 'warn' : 'good';

  return (
    <div className="race-pitwall">
      <ScreenHeader
        eyebrow="PIT WALL / SESSÃO DE CORRIDA"
        title="Estratégia & Telemetria"
        right={<>
          <span className="page-tag navy">VOLTA {shown ? `${shown.lap}/${result?.totalLaps ?? track?.laps ?? 0}` : `0/${track?.laps ?? 0}`}</span>
          <span className={`page-tag ${result?.failed ? 'red' : ''}`}>{result ? (result.failed ? 'DNF' : 'AO VIVO') : 'STANDBY'}</span>
        </>}
      />

      <div className="pitwall-top">
        <Panel title="Pit Wall / Controle de Corrida" right={<span className="muted">Sem visual de pista (MVP) — foco em decisão</span>}>
          <div className="pitwall-controls">
            <label className="part-row">
              <span className="part-label">Circuito</span>
              <select className="select" value={effectiveTrackId} onChange={(e) => setTrackId(e.target.value)} disabled={!!currentEntry && !currentEntry.completed}>
                {TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.country}) - {t.laps}v</option>
                ))}
              </select>
            </label>
            <div className="actions">
              <button className="btn btn-primary" type="button" onClick={onRun}>SIMULAR CORRIDA</button>
              <button className="btn" type="button" onClick={onApply} disabled={!result}>Aplicar desgaste</button>
              <button className="btn" type="button" onClick={onRecord} disabled={!canRecord}>Registrar no campeonato</button>
            </div>
            {msg ? <p className="hint">{msg}</p> : <p className="hint">Pit wall: acompanhe tempos, temperatura, knock e desgaste. Falha é causal.</p>}
          </div>
        </Panel>
      </div>

      <div className="pitwall-grid">
        <Panel title="Quadro de Tempos">
          <div className="timing-board">
            <div className="timing-head"><span>POS</span><span>PILOTO/EQUIPE</span><span>VOLTA</span><span>TEMPO</span><span>STATUS</span></div>
            <div className={`timing-row ${statusColor}`}>
              <span className="pos">P{result ? result.position : '-'}</span>
              <span>Sua Equipe</span>
              <span>{shown ? `${shown.lap}/${result?.totalLaps ?? track?.laps ?? 0}` : `0/${track?.laps ?? 0}`}</span>
              <span>{shown ? formatTime(shown.totalTimeSec) : '--:--.-'}</span>
              <span className="status-pill">{result ? (result.failed ? 'DNF' : 'RUN') : 'STBY'}</span>
            </div>
            <div className="timing-row muted-row">
              <span className="pos">P-</span><span>Rivais (sim. comparativa)</span><span>{track?.laps ?? 0}/{track?.laps ?? 0}</span><span>-</span><span className="status-pill">SIM</span>
            </div>
          </div>
          <div className="track-meta">
            <div className="meta-box"><span className="meta-k">Etapa</span><span className="meta-v">{currentEntry ? `#${currentEntry.round}` : 'Livre'}</span></div>
            <div className="meta-box"><span className="meta-k">Pista</span><span className="meta-v">{track?.name}</span></div>
            <div className="meta-box"><span className="meta-k">Stress</span><span className="meta-v">{Math.round((track?.stress ?? 0) * 100)}%</span></div>
            <div className="meta-box"><span className="meta-k">Temp base</span><span className="meta-v">{track?.baseTempC}°C</span></div>
            <div className="meta-box"><span className="meta-k">Motor</span><span className="meta-v">{profile.label}</span></div>
          </div>
          {result ? (
            <label className="slider" style={{ marginTop: 10 }}>
              <div className="slider-row"><span className="slider-label">Rever volta</span><span className="slider-value">{viewLap}/{result.snapshots.length}</span></div>
              <input className="slider-input" type="range" min={1} max={Math.max(1, result.snapshots.length)} value={Math.max(1, viewLap)} onChange={(e) => setViewLap(Number(e.target.value))} />
            </label>
          ) : null}
        </Panel>

        <Panel title="Telemetria ao Vivo">
          {shown ? (
            <>
              <div className="telemetry-grid">
                <TelemetryCell label="RPM" value={shown.rpm.toFixed(0)} unit="rpm" warn={shown.rpm > profile.redlineRpm * 0.98} />
                <TelemetryCell label="TEMP" value={shown.tempC.toFixed(0)} unit="°C" warn={shown.tempC > 130} />
                <TelemetryCell label="EGT" value={shown.egtC.toFixed(0)} unit="°C" warn={shown.egtC > 900} />
                <TelemetryCell label="KNOCK" value={(shown.knock * 100).toFixed(0)} unit="%" warn={shown.knock > 0.2} />
                <TelemetryCell label="ÓLEO" value={shown.oilPressureBar.toFixed(2)} unit="bar" warn={shown.oilPressureBar < 1.5} />
                <TelemetryCell label="DANO MÁX" value={(shown.maxDamage * 100).toFixed(1)} unit="%" warn={shown.maxDamage > 0.7} />
              </div>
              <div className="lap-bars">
                <StatBar label="Temperatura" value={shown.tempC} max={220} color={shown.tempC > 130 ? 'red' : shown.tempC > 110 ? 'amber' : 'green'} showValue={`${shown.tempC.toFixed(0)}°C`} />
                <StatBar label="Detonação" value={shown.knock} max={1} color={shown.knock > 0.35 ? 'red' : shown.knock > 0.15 ? 'amber' : 'green'} showValue={`${(shown.knock * 100).toFixed(0)}%`} />
                <StatBar label="Dano máximo" value={shown.maxDamage} max={1} color={shown.maxDamage >= 0.9 ? 'red' : shown.maxDamage >= 0.7 ? 'amber' : 'green'} showValue={`${(shown.maxDamage * 100).toFixed(1)}%`} />
              </div>
              <p className="hint" style={{ marginTop: 8 }}>Volta {shown.lap}: tempo {formatTime(shown.lapTimeSec)} (acum. {formatTime(shown.totalTimeSec)})</p>
            </>
          ) : (
            <div className="telemetry-idle">
              <div className="idle-title">AGUARDANDO SESSÃO</div>
              <p className="muted">Execute a simulação para ver telemetria volta a volta.</p>
              <div className="telemetry-grid dim">
                <TelemetryCell label="RPM" value="----" unit="" />
                <TelemetryCell label="TEMP" value="--" unit="°C" />
                <TelemetryCell label="EGT" value="---" unit="°C" />
                <TelemetryCell label="KNOCK" value="--" unit="%" />
                <TelemetryCell label="ÓLEO" value="-.--" unit="bar" />
                <TelemetryCell label="DANO MÁX" value="--.-" unit="%" />
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Rádio / Engenharia">
          {!result ? <p className="muted">Sem mensagens. O rádio aparece durante/apos a simulação.</p> : (
            <div className="radio-log">
              <div className={result.failed ? 'result-badge bad' : 'result-badge good'}>
                {result.failed ? `DNF - falha na volta ${result.completedLaps}/${result.totalLaps}` : `BANDEIRADA - P${result.position} (${formatTime(result.totalTimeSec)})`}
              </div>
              {result.failureReport ? (
                <div className="report"><div className="report-mode">{labelMode(result.failureReport.mode)}</div><p className="report-cause">{result.failureReport.cause}</p></div>
              ) : <p className="muted">Corrida concluída sem falha mecânica.</p>}
              {last ? <p className="hint">Última leitura: EGT {last.egtC.toFixed(0)}°C · Temp {last.tempC.toFixed(0)}°C · Knock {(last.knock * 100).toFixed(0)}% · Óleo {last.oilPressureBar.toFixed(2)} bar</p> : null}
              <div className="warnings">
                <div className="warnings-title">Mensagens</div>
                <ul>
                  {(result.failureReport?.warnings?.length ? result.failureReport.warnings.slice(-8) : ['Sem alertas críticos.']).map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Estado do Motor (pós-corrida / atual)">
        <div className="wear-list wear-grid">
          {Object.entries((result?.finalParts ?? engine.parts)).map(([slot, part]) => {
            const spec = PARTS.find((p) => p.id === part.specId);
            const dmg = part.damage;
            const color = dmg >= 0.9 ? 'red' : dmg >= 0.7 ? 'amber' : 'green';
            return <StatBar key={slot} label={spec?.name ?? slot} value={dmg} max={1} color={color} showValue={`${(dmg * 100).toFixed(1)}%`} />;
          })}
        </div>
      </Panel>
    </div>
  );
}

function TelemetryCell({ label, value, unit, warn }: { label: string; value: string; unit: string; warn?: boolean }) {
  return (
    <div className={`telemetry-cell ${warn ? 'warn' : ''}`}>
      <span className="telemetry-label">{label}</span>
      <span className="telemetry-value">{value}<small>{unit}</small></span>
    </div>
  );
}

function labelMode(mode: string): string {
  const map: Record<string, string> = { piston_melt: 'Pistão fundido', ring_break: 'Anel quebrado', head_gasket: 'Junta do cabeçote', valve_float: 'Flutuação de válvula', bearing_spin: 'Bronzina girada', turbo_overspeed: 'Turbo em overspeed', crank_bearing: 'Mancal do virabrequim', gearbox_clutch: 'Câmbio/embreagem' };
  return map[mode] ?? mode;
}

function formatTime(totalSec: number): string { const m = Math.floor(totalSec / 60); const s = totalSec - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; }
