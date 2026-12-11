import { useMemo } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { Metric } from '@/ui/Metric';
import { CircuitMap } from './CircuitMap';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { getInstalledSpecs } from '@/game/state/engine';
import { getDynoCurve, getEngineProfile } from '@/game/sim';
import rules from '@/game/data/rules.json';
import type { Rules } from '@/game/sim/rules';
import { DRIVER_NAME, TEAM_NAME, money, pad2 } from '@/app/presentation';
import { withPlayer } from '@/app/championship';

const typedRules = rules as Rules;

export function DashboardScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const season = useAppStore((s) => s.save.season);
  const team = useAppStore((s) => s.save.team);
  const setScreen = useAppStore((s) => s.setScreen);

  const specs = useMemo(() => getInstalledSpecs(engine), [engine]);
  const curve = useMemo(() => getDynoCurve(engine, specs, typedRules), [engine, specs]);
  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);

  const entry = season.calendar.find((c) => c.round === season.round);
  const track = entry ? getTrackById(entry.trackId) : undefined;
  const trackName = track?.name ?? 'Temporada encerrada';
  const player = withPlayer(
    season.standings.find((s) => s.teamId === 'player')?.points ?? 0,
    season.standings.find((s) => s.teamId === 'player')?.wins ?? 0,
  );
  const driverPos = player.findIndex((d) => d.isPlayer) + 1;
  const reliability = specs.length
    ? Math.round((specs.reduce((sum, s) => sum + s.reliability, 0) / specs.length) * 100)
    : 0;

  const upcoming = season.calendar.filter((c) => c.round > season.round && !c.completed).slice(0, 3);
  const activities = buildActivities(season.history, trackName, profile.label, team.cash);

  return (
    <ScreenFrame
      eyebrow={`TEMPORADA ${season.year} / PREPARAÇÃO PARA ${trackName.toUpperCase()}`}
      title="Visão geral da equipe"
      tags={<Tag tone="red">RODADA {pad2(season.round)} / {trackName.toUpperCase()}</Tag>}
      footerLeft={`F1 CLASS • TEMPORADA ${season.year} • DIRETORIA DE EQUIPE`}
      footerRight="AUTOSAVE ON"
    >
      <div className="split">
        <div className="stack tight">
          <Panel
            title={<>PRÓXIMA ETAPA / RONDA {pad2(season.round)}</>}
            right={<Tag tone="navy">{season.year} SEASON</Tag>}
          >
            <div className="race-hero">
              <CircuitMap label={`${trackName.toUpperCase()} / ${track?.country?.toUpperCase() ?? '—'}`} />
              <div className="hero-details">
                <span className="hero-date">RODADA {pad2(season.round)} • {season.year}</span>
                <h2 className="hero-title">GP DE {trackName.toUpperCase()}</h2>
                <span className="hero-meta">{track ? `${track.country} • ${track.laps} voltas` : 'Calendário encerrado'}</span>
                <Tag tone="red" className="hero-tag">QUALIFICAÇÃO / 14:00</Tag>
                <button className="btn btn-primary hero-action" type="button" onClick={() => setScreen('race')}>
                  ABRIR EVENTO
                </button>
              </div>
            </div>
            <div className="round-list">
              {upcoming.length === 0 ? <span className="muted">Nenhuma etapa restante no calendário.</span> : null}
              {upcoming.map((item) => {
                const next = getTrackById(item.trackId);
                return (
                  <div className="round-row" key={item.round}>
                    <span className="round-no">{pad2(item.round)}</span>
                    <span className="round-name">{next?.name ?? item.trackId}</span>
                    <span className="round-meta">{next?.country ?? '—'} • {next?.laps ?? 0}V</span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel
            title="ATIVIDADES / EQUIPE"
            right={<Tag tone="yellow">HOJE</Tag>}
          >
            {activities.map((item) => (
              <div className="activity-row" key={item.text}>
                <Tag tone={item.tone} className="activity-tag">{item.tag}</Tag>
                <span className="activity-text">{item.text}</span>
                <span className="activity-time">{item.time}</span>
              </div>
            ))}
          </Panel>
        </div>

        <div className="stack">
          <Panel title="RESUMO / EQUIPE" right={<Tag tone="soft">RODADA {pad2(season.round)}</Tag>}>
            <div className="metric-grid two">
              <Metric label="PONTOS" value={player.find((d) => d.isPlayer)?.points ?? 0} note={`APÓS ${season.history.length} ETAPAS`} noteTone="muted" />
              <Metric label="SALDO" value={money(team.cash)} note="CAIXA" noteTone="muted" />
              <Metric label="POTÊNCIA" value={`${curve.peakPowerCv.toFixed(0)} cv`} note={profile.label} noteTone="muted" />
              <Metric
                label="CONFIABILIDADE"
                value={`${reliability}%`}
                note={`${specs.length} COMPONENTES`}
                noteTone={reliability >= 90 ? 'green' : 'red'}
              />
            </div>
            <div className="driver-card">
              <div className="driver-info">
                <span className="driver-k">PILOTO PRINCIPAL</span>
                <span className="driver-name">{DRIVER_NAME}</span>
                <span className="driver-meta">{TEAM_NAME} • {profile.layout} {profile.aspiration === 'turbo' ? 'TURBO' : 'ASPIRADO'}</span>
              </div>
              <Tag tone="yellow">P{driverPos}</Tag>
            </div>
            <div className="note-card">
              <span className="note-k">CONTRATO DE PATROCÍNIO</span>
              <span className="note-v">Orçamento de {money(team.cash)} liberado para a próxima etapa.</span>
            </div>
          </Panel>
        </div>
      </div>
    </ScreenFrame>
  );
}

function buildActivities(
  history: Array<{ trackId: string; position: number; points: number; failed: boolean }>,
  trackName: string,
  engineLabel: string,
  cash: number,
) {
  if (history.length > 0) {
    const last = history[history.length - 1];
    const lastTrack = getTrackById(last.trackId);
    return [
      { tag: 'HOJE', tone: 'yellow' as const, text: `Resultado: ${last.failed ? 'DNF' : `P${last.position}`} em ${lastTrack?.name ?? last.trackId}`, time: `${last.points} pts` },
      { tag: 'ONTEM', tone: 'cream' as const, text: `Telemetria revisada do ${engineLabel}`, time: '16:20' },
      { tag: 'ONTEM', tone: 'cream' as const, text: `Caixa conferido em ${money(cash)}`, time: '11:05' },
    ];
  }
  return [
    { tag: 'HOJE', tone: 'yellow' as const, text: `Preparação para o GP de ${trackName}`, time: '09:40' },
    { tag: 'ONTEM', tone: 'cream' as const, text: `${engineLabel} calibrado na bancada`, time: '16:20' },
    { tag: 'ONTEM', tone: 'cream' as const, text: `Diretoria liberou ${money(cash)}`, time: '11:05' },
  ];
}
