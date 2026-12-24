import {TeamCar} from '@/art/TeamCar';
import { useMemo } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { Metric } from '@/ui/Metric';
import {routePath} from '@/game/data/routes';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { getEffectiveInstalledSpecs } from '@/game/state/engine';
import { getEngineProfile } from '@/game/sim';
import { money, pad2 } from '@/app/presentation';
import { canCoverDebt, payment } from '@/game/sim/economy';


export function DashboardScreen() {
  const engine = useAppStore((s) => s.save.engine);
  const season = useAppStore((s) => s.save.season);
  const recoverable = useAppStore(s=>canCoverDebt(s.save));
  const team = useAppStore((s) => s.save.team);
  const research = useAppStore((s) => s.save.research);
  const setScreen = useAppStore((s) => s.setScreen);

  const specs = useMemo(() => getEffectiveInstalledSpecs(engine, research), [engine, research]);

  const profile = useMemo(() => getEngineProfile(engine, specs), [engine, specs]);

  const entry = season.calendar.find((c) => c.round === season.round);
  const track = entry ? getTrackById(entry.trackId) : undefined;
  const trackName = track?.name ?? 'Temporada encerrada';
  const round = track ? pad2(season.round) : 'FIM';

  const id=useAppStore(s=>s.save.identity);
  const player=season.standings.filter(s=>['player','second'].includes(s.teamId)||s.teamId.startsWith('former/')).reduce((a,s)=>({points:a.points+s.points,wins:a.wins+s.wins}),{points:0,wins:0});
  const playerPoints = player?.points ?? 0;
  const playerWins = player?.wins ?? 0;
  const reliability = specs.length
    ? Math.round((specs.reduce((sum, s) => sum + s.reliability, 0) / specs.length) * 100)
    : 0;

  const upcoming = season.calendar.filter((c) => c.round > season.round && !c.completed).slice(0, 3);
  const activities = buildActivities(season.history, trackName, profile.label, team.cash);

  return (
    <ScreenFrame
      eyebrow={`TEMPORADA ${season.year} / ${track ? "PREPARAÇÃO PARA "+trackName.toUpperCase() : "RESULTADO FINAL"}`}
      title="Painel da equipe"
      tags={<button className="season-steps" onClick={()=>setScreen('calendar')} title="Ver calendário">
        <b>{season.history.length} / {season.calendar.length} GPs concluídos</b>
        <span>{season.calendar.map(c=><i key={c.round} className={c.completed?'passed':season.round===c.round?'next':''}/>)}</span>
      </button>}
      footerLeft={`F1 CLASS • TEMPORADA ${season.year} • DIRETORIA DE EQUIPE`}
      footerRight="F1 CLASS"
    >
      <div className="welcome">
        <b>{team.cash<0?'Orçamento esgotado':track?'Próximo passo':'Campeonato encerrado'}</b>
        {recoverable?'Venda peças de reserva na Oficina para cobrir o saldo negativo.':team.cash<0?'O valor do estoque não cobre a dívida. Confira o balanço em Finanças.':!track?'Veja o resultado e avance para a próxima temporada.':!team.sponsor?'Escolha um patrocinador e teste o motor antes da largada.':'Confira o desgaste na garagem antes do próximo GP.'}
        <button className="btn btn-sm btn-primary" onClick={()=>setScreen(recoverable?'workshop':team.cash<0?'finance':!track?'race':team.sponsor?'garage':'finance')}>{recoverable?'Vender peças':team.cash<0?'Ver balanço':!track?'Resultado':team.sponsor?'Abrir garagem':'Escolher contrato'}</button>
      </div>
      <div className="split">
        <div className="stack tight">
          <Panel
            title={track?"PRÓXIMA ETAPA":"TEMPORADA ENCERRADA"}
            right={track&&<Tag tone="yellow">RODADA {round}</Tag>}
          >
            <div className="race-hero">
              <div className="grid-sunset"><TeamCar name={id.name} color={id.color} number={id.numbers[0]}/></div>
              <div className="hero-details">
                {track&&<svg className="track-preview" aria-hidden="true" viewBox="0 0 1000 440">
                  <path d={routePath(track.id)+'Z'} stroke="currentColor" fill="none" strokeWidth="30"/>
                  <path d="M775 358v68" stroke="#ff5342" strokeWidth="38"/>
                </svg>}
                <h2 className="hero-title">{track?'GP DE ':''}{trackName.toUpperCase()}</h2>
                <span className="hero-meta">{track ? `${track.country} • ${track.laps} voltas • ${track.km.toLocaleString('pt-BR')} km • ${track.baseTempC} °C` : 'Calendário encerrado'}</span>
                <Tag tone="red" className="hero-tag">{track?'CORRIDA / 14:00':'FIM DE TEMPORADA'}</Tag>
                <button className="btn btn-primary hero-action" type="button" onClick={() => setScreen('race')}>
                  {track?'ABRIR EVENTO':'VER RESULTADO'}
                </button>
              </div>
            </div>
            <div className="round-list">
              {upcoming.length === 0 ? <span className="muted">Nenhuma etapa restante no calendário.</span> : null}
              {upcoming.map((item) => {
                const next = getTrackById(item.trackId);
                return (
                  <button className="round-row" key={item.round} onClick={()=>setScreen('calendar')}>
                    <span className="round-no">{pad2(item.round)}</span>
                    <span className="round-name">{next?.name ?? item.trackId}</span>
                    <span className="round-meta">{next?.country ?? '—'} • {next?.laps ?? 0} voltas</span>
                  </button>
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
          <Panel title="RESUMO DA EQUIPE" right={<Tag tone="yellow">{playerWins} VIT</Tag>}>
            <div className="metric-grid two">
              <Metric label="PONTOS" value={playerPoints} note={`APÓS ${season.history.length} ETAPAS`} noteTone="muted" />
              <Metric label="SALDO" value={money(team.cash)} note="CAIXA" noteTone="muted" />
              <Metric label="MOTOR 01" value={profile.layout} note={profile.label} noteTone="muted" />
              <Metric
                label="CONFIABILIDADE"
                value={`${reliability}%`}
                note={`${specs.length} COMPONENTES`}
                noteTone={reliability >= 90 ? 'green' : 'red'}
              />
            </div>
            <div className="driver-card">
              <div className="driver-info">
                <span className="driver-k">PILOTOS</span>
                <span className="driver-name">{id.drivers.join('  /  ')}</span>
                <span className="driver-meta">{id.name} • {profile.layout} {profile.aspiration === 'turbo' ? 'TURBO' : 'ASPIRADO'}</span>
              </div>
              <span className="team-numbers">#{id.numbers[0]}<br/>#{id.numbers[1]}</span>
            </div>
            <div className="note-card">
              <span className="note-k">CONTRATO DE PATROCÍNIO</span>
              <span className="note-v">{team.sponsor ? team.sponsor+' • até o GP '+team.sponsorUntil+' • '+money(payment(team.sponsor,0,playerWins))+'/GP ('+playerWins+' '+(playerWins===1?'vitória':'vitórias')+')' : track?'Novas propostas em Finanças.':'Contratos encerrados.'}</span>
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