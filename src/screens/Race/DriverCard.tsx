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
  const sector = last ? formatLap(last.lapTimeSec / 3) : '—';

  return (
    <section className="race-card">
      <div className="race-card-header">
        <div className="driver-race-id">
          <span className="driver-race-name">{driver.toUpperCase()}</span>
          <span className="driver-race-sub">CARRO 01 / {team.toUpperCase()}</span>
        </div>
        <Tag tone={statusTone}>{statusLabel}</Tag>
      </div>
      <div className="race-data-grid">
        <div className="race-data-group">
          <span className="race-data-line">MELHOR <b>{Number.isFinite(best) ? formatLap(best) : '—'}</b></span>
          <span className="race-data-line">ÚLTIMA <b>{last ? formatLap(last.lapTimeSec) : '—'}</b></span>
        </div>
        <div className="race-data-group">
          <span className="race-data-line">PNEUS QUALI 1</span>
          <span className="race-data-line muted">VOLTA {lap} / {totalLaps}</span>
        </div>
        <div className="race-data-group">
          <span className="race-data-line muted">COMBUSTÍVEL</span>
          <span className="race-data-fuel">{fuel}</span>
        </div>
      </div>
      <div className="lap-progress" aria-hidden="true">
        <span style={{ width: `${Math.max(2, progress)}%` }} />
      </div>
      <div className="sector-row">
        <span className="sector">S1 <strong>{sector}</strong></span>
        <span className="sector">S2 <strong>{sector}</strong></span>
        <span className="sector">S3 <strong>{sector}</strong></span>
      </div>
      <div className="race-actions">
        <button className="btn btn-primary" type="button" onClick={onRun}>
          {result ? 'OUTRA VOLTA' : 'SIMULAR CORRIDA'}
        </button>
        <button className="btn" type="button" onClick={onRecord} disabled={!canRecord}>REGISTRAR NO CAMPEONATO</button>
        <button className="btn btn-cream" type="button" onClick={onApply} disabled={!result}>APLICAR DESGASTE</button>
      </div>
    </section>
  );
}
