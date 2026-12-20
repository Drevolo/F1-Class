import { useMemo, useState } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Tag } from '@/ui/Tag';
import { SessionBar } from './SessionBar';
import { PitMap } from './PitMap';
import { DriverCard } from './DriverCard';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { getEffectiveInstalledSpecs } from '@/game/state/engine';
import { runRace, getEngineProfile } from '@/game/sim';
import type { RaceResult } from '@/game/sim';
import { DRIVER_NAME, TEAM_NAME, formatLap, pad2 } from '@/app/presentation';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';

const typedRules = rules as Rules;

export function RaceScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const seed = useAppStore((s) => s.save.seed);
  const season = useAppStore((s) => s.save.season);
  const research = useAppStore((s) => s.save.research);
  const applyEnduranceWear = useAppStore((s) => s.applyEnduranceWear);
  const recordRaceResult = useAppStore((s) => s.recordRaceResult);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [msg, setMsg] = useState('');

  const specs = useMemo(() => getEffectiveInstalledSpecs(engine, research), [engine, research]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);
  const entry = season.calendar.find((c) => c.round === season.round);
  const track = entry ? getTrackById(entry.trackId) : undefined;
  const totalLaps = track?.laps ?? 0;
  const laps = result?.snapshots.length ?? 0;
  const shown = result?.snapshots[result.snapshots.length - 1];
  const best = result ? result.snapshots.reduce((min, snap) => Math.min(min, snap.lapTimeSec), Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
  const trackName = track?.name ?? 'Temporada encerrada';

  const onRun = () => {
    if (!track) return;
    const race = runRace(engine, specs, typedRules, track, seed + track.laps + season.round);
    setResult(race);
    setMsg(race.failed ? `Falha mecânica na volta ${race.completedLaps}: ${race.failureReport?.cause ?? 'causa desconhecida'}` : `Bandeirada: P${race.position} em ${formatLap(race.totalTimeSec)}.`);
  };
  const onApply = () => {
    if (!result) return;
    applyEnduranceWear(result.finalParts);
    setMsg('Desgaste da corrida aplicado ao motor.');
  };
  const onRecord = () => {
    if (!result || !track) return;
    const response = recordRaceResult({ trackId: track.id, position: result.position, totalTimeSec: result.totalTimeSec, failed: result.failed });
    setMsg(response.message);
  };

  const canRecord = !!result && !!entry && !entry.completed && entry.trackId === track?.id;
  const statusLabel = result ? (result.failed ? 'DNF' : `P${result.position}`) : 'OUT LAP';
  const statusTone = result ? (result.failed ? 'red' : 'green') : 'blue';

  return (
    <ScreenFrame
      eyebrow={`FIM DE SEMANA / GP DE ${trackName.toUpperCase()}`}
      title="Simulação de corrida"
      tags={<Tag tone="red">{result ? (result.failed ? 'DNF' : 'BANDEIRADA') : 'PRONTO PARA LARGAR'}</Tag>}
      footerLeft="F1 CLASS • PIT WALL • CORRIDA"
      footerRight="DIRETOR DE EQUIPE / ONLINE"
    >
      <div className="pitwall">
        <SessionBar
          trackName={trackName}
          trackTemp={track?.baseTempC ?? 29}
          grip={Math.round((profile.aspiration === 'turbo' ? 1 : 0) * 2)}
          sessionBest={Number.isFinite(best) ? formatLap(best) : '-'}
        />
        <PitMap lap={laps} totalLaps={Math.max(1, totalLaps)} driver={DRIVER_NAME} />
        <DriverCard
          driver={DRIVER_NAME}
          team={TEAM_NAME}
          result={result}
          lap={laps}
          totalLaps={totalLaps}
          statusLabel={statusLabel}
          statusTone={statusTone}
          canRecord={canRecord}
          onRun={onRun}
          onApply={onApply}
          onRecord={onRecord}
        />
        <span className="hint race-hint">
          {msg || 'Simulação determinística: cada volta consome o motor e pode gerar falha causal.'}
          {shown ? `  • Volta ${pad2(shown.lap)} • EGT ${shown.egtC.toFixed(0)}°C • Água ${shown.tempC.toFixed(0)}°C • Knock ${(shown.knock * 100).toFixed(0)}%` : ''}
        </span>
      </div>
    </ScreenFrame>
  );
}
