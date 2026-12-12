import { Tag, type TagTone } from '@/ui/Tag';
import type { RaceResult } from '@/game/sim';
import { formatLap } from '@/app/presentation';

interface DriverCardProps {
  driver: string;
  team: string;
  result: RaceResult | null;
  lap: number;
  totalLaps: number;
  statusLabel: string;
  statusTone: TagTone;
  canRecord: boolean;
  onRun: () => void;
  onApply: () => void;
  onRecord: () => void;
}

export function DriverCard({
  driver, team, result, lap, totalLaps, statusLabel, statusTone,
  canRecord, onRun, onApply, onRecord,
}: DriverCardProps) {
  const snaps = result?.snapshots ?? [];
  const last = snaps[snaps.length - 1];
  const best = snaps.reduce((min, snap) => Math.min(min, snap.lapTimeSec), Number.POSITIVE_INFINITY);
  const progress = totalLaps > 0 ? Math.max(0, Math.min(100, (lap / totalLaps) * 100)) : 0;
  const fuel = `${(2 + Math.max(0, totalLaps - lap) * 0.4).toFixed(1)} L`;
  const sector = last ? formatLap(last.lapTimeSec / 3) : '-';
  const failure = result?.failureReport;

  return (
    <section className="race-card">
      <div className="race-card-header">
        <div className="driver-race-id">
          <span className="driver-race-name">{driver.toUpperCase()}</span>
          <span className="driver-race-meta">{team.toUpperCase()} • HALCYON H1</span>
        </div>
        <Tag tone={statusTone}>{statusLabel}</Tag>
      </div>
      <div className="race-card-body">
        <div className="race-telemetry">
          <div className="tel-cell"><span className="tel-k">ÚLTIMA VOLTA</span><span className="tel-v">{last ? formatLap(last.lapTimeSec) : '-'}</span></div>
          <div className="tel-cell"><span className="tel-k">MELHOR</span><span className="tel-v gold">{Number.isFinite(best) ? formatLap(best) : '-'}</span></div>
          <div className="tel-cell"><span className="tel-k">SETOR 2</span><span className="tel-v">{sector}</span></div>
          <div className="tel-cell"><span className="tel-k">COMBUSTÍVEL</span><span className="tel-v green">{fuel}</span></div>
        </div>
        <div className="lap-progress">
          <div className="lap-progress-top">
            <span className="lap-progress-k">PROGRESSO / VOLTA {lap} DE {totalLaps}</span>
            <span className="lap-progress-v">{Math.round(progress)}%</span>
          </div>
          <div className="lap-progress-track">
            <span className="lap-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
        {failure ? (
          <div className="note-card">
            <span className="note-k">RELATÓRIO DE FALHA / VOLTA {failure.lap}</span>
            <span className="note-v">{failure.cause}</span>
            <span className="note-sub">Peça: {failure.partSpecId} • Modo: {failure.mode} • Fator dominante: {failure.dominantFactor}</span>
          </div>
        ) : null}
        <div className="race-actions">
          <button className="btn btn-primary" type="button" onClick={onRun} disabled={totalLaps === 0}>SIMULAR CORRIDA</button>
          <button className="btn" type="button" onClick={onApply} disabled={!result}>APLICAR DESGASTE</button>
          <button className="btn" type="button" onClick={onRecord} disabled={!canRecord}>REGISTRAR RESULTADO</button>
        </div>
      </div>
    </section>
  );
}
