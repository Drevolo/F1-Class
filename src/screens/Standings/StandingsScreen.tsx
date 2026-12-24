import {Helmet} from '@/art/Helmet';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { constructorStandings, withPlayer } from '@/app/championship';
import { money, pad2 } from '@/app/presentation';
import { CHAMPION_PRIZE } from '@/game/sim/economy';

const PODIUM_LABELS = ['01 / LÍDER', '02 / P2', '03 / P3'];
const PODIUM_CLASSES = ['first', 'second', 'third'];

export function StandingsScreen() {
  const identity=useAppStore(s=>s.save.identity);
  const season = useAppStore((s) => s.save.season);
  const playerEntry = season.standings.find((entry) => entry.teamId === 'player');
  const drivers = withPlayer(playerEntry?.points ?? 0, playerEntry?.wins ?? 0, season.standings,identity);
  const constructors = constructorStandings(drivers);
  const podium = drivers.slice(0, 3);
  const totalPoints = drivers.reduce((sum, driver) => sum + driver.points, 0);
  const nextEntry = season.calendar.find((entry) => entry.round === season.round && !entry.completed);
  const nextTrack = nextEntry ? getTrackById(nextEntry.trackId) : undefined;
  const championMoney = season.history.reduce((sum, r) => sum + (r.championBonus ?? 0), 0);
  const player = drivers.find((driver) => driver.isPlayer);
  const leader = drivers[0];
  const gap = player && leader
    ? player.id === leader.id
      ? player.points - (drivers[1]?.points ?? 0)
      : leader.points - player.points
    : 0;
  const gapText = !season.history.length ? 'Aguardando a primeira etapa.' : player && leader
    ? player.id === leader.id
      ? `${player.driver} lidera com ${gap} pontos de vantagem sobre ${drivers[1]?.driver ?? 'o pelotão'}.`
      : `${player.driver} persegue ${leader.driver} com ${gap} pontos de desvantagem.`
    : 'Temporada pronta para começar.';

  return (
    <ScreenFrame
      eyebrow="PONTUAÇÃO / PILOTOS E CONSTRUTORES"
      title="Classificação do campeonato"
      tags={<Tag tone="yellow">APÓS {season.history.length} ETAPAS</Tag>}
      footerLeft={`F1 CLASS • TEMPORADA ${season.year} • TABELA OFICIAL`}
      footerRight={`ATUALIZADA / RODADA ${pad2(Math.min(season.round,season.calendar.length))}`}
    >
      <div className="standings-page">
        <div className="podium-row">
          {podium.map((driver, index) => (
            <div className={`podium-card ${PODIUM_CLASSES[index]}`} key={driver.id}>
              <Helmet driver={driver.driver}/>
              <Tag tone="cream" className="podium-tag">{PODIUM_LABELS[index]}</Tag>
              <span className="podium-name">{driver.driver}</span>
              <span className="podium-team">{driver.team}</span>
              <span className="podium-pts">{driver.points} PTS</span>
            </div>
          ))}
        </div>

        <div className="standings-lower">
          <Panel
            title="PILOTOS / CAMPEONATO MUNDIAL"
            right={<Tag tone="navy">CAMPEONATO</Tag>}
          >
            <div className="dtable">
              <div className="dtable-head cols-drivers">
                <span>POS</span><span>PILOTO</span><span>EQUIPE</span><span>PTS</span><span>VIT.</span>
              </div>
              {drivers.map((driver, index) => (
                <div className={`drow cols-drivers${driver.isPlayer ? ' highlight' : ''}`} key={driver.id}>
                  <span className={`pos${index === 0 ? ' top' : ''}`}>{pad2(index + 1)}</span>
                  <span className="name">{driver.driver}</span>
                  <span className="sub">{driver.team}</span>
                  <span className="num">{driver.points}</span>
                  <span className="small">{driver.wins}</span>
                </div>
              ))}
            </div>
            <span className="hint">Pontos por posição: 9, 6, 4, 3, 2 e 1. Abandono não pontua.</span>
          </Panel>

          <div className="stack tight">
            <Panel title="CONSTRUTORES" right={<Tag tone="navy">CAMPEONATO</Tag>}>
              <div className="team-list">
                {constructors.map((team: { team: string; points: number }, index: number) => (
                  <div className="team-row" key={team.team}>
                    <span className={`team-pos${index === 0 ? ' leader' : ''}`}>{index + 1}</span>
                    <span className="team-name">{team.team}</span>
                    <span className="team-pts">{team.points} pts</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title={`TEMPORADA / APÓS ${season.history.length} ETAPAS`} right={<Tag tone="navy">CAMPEONATO</Tag>}>
              <div className="season-summary">
                <div className="season-cell">
                  <span className="season-k">ETAPAS</span>
                  <span className="season-v">{season.history.length} / {season.calendar.length}</span>
                </div>
                <div className="season-cell">
                  <span className="season-k">PONTOS DISTRIBUÍDOS</span>
                  <span className="season-v">{totalPoints}</span>
                </div>
                <div className="season-cell">
                  <span className="season-k">PRÊMIO DE CAMPEÃO</span>
                  <span className="season-v">{money(championMoney || CHAMPION_PRIZE)}</span>
                </div>
              </div>
              <Tag tone="yellow" className="next-gp">
                PRÓXIMA / {nextTrack ? `GP DE ${nextTrack.name.toUpperCase()}` : 'TEMPORADA ENCERRADA'}
              </Tag>
              <span className="season-note">{championMoney
                ? `Campeão mundial: ${money(championMoney)} recebidos no encerramento.`
                : `${gapText} O título de pilotos rende ${money(CHAMPION_PRIZE)} na última etapa.`}</span>
            </Panel>
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}
