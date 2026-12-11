import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { pad2 } from '@/app/presentation';

export function CalendarScreen() {
  const season = useAppStore((s) => s.save.season);
  const setScreen = useAppStore((s) => s.setScreen);
  const nextRound = season.round > season.calendar.length ? 'FIM' : pad2(season.round);

  return (
    <ScreenFrame
      eyebrow="TEMPORADA / AGENDA"
      title={`Calendário ${season.year}`}
      tags={<Tag tone="red">RODADA {nextRound}</Tag>}
      footerLeft={`F1 CLASS • TEMPORADA ${season.year} • CALENDÁRIO`}
      footerRight={`${season.history.length} / ${season.calendar.length} ETAPAS`}
    >
      <Panel title="CALENDÁRIO / CAMPEONATO MUNDIAL" right={<Tag tone="navy">{season.year} SEASON</Tag>}>
        <div className="dtable calendar-table">
          <div className="dtable-head cols-calendar">
            <span>#</span><span>GRANDE PRÊMIO</span><span>PAÍS</span><span>VOLTAS</span><span>STATUS</span>
          </div>
          {season.calendar.map((entry) => {
            const track = getTrackById(entry.trackId);
            const current = entry.round === season.round && !entry.completed;
            const status = entry.completed ? 'CONCLUÍDA' : current ? 'PRÓXIMA' : 'PENDENTE';
            return (
              <div className={`drow cols-calendar${current ? ' highlight' : ''}`} key={entry.round}>
                <span className="pos">{pad2(entry.round)}</span>
                <span className="name">{track ? `GP DE ${track.name.toUpperCase()}` : entry.trackId}</span>
                <span className="sub">{track?.country ?? '—'}</span>
                <span className="num">{track?.laps ?? '—'}</span>
                <span>
                  <Tag tone={entry.completed ? 'green' : current ? 'yellow' : 'cream'}>{status}</Tag>
                </span>
              </div>
            );
          })}
        </div>
        <div className="actions calendar-actions">
          <button className="btn btn-primary" type="button" onClick={() => setScreen('race')}>IR PARA CORRIDA</button>
          <button className="btn" type="button" onClick={() => setScreen('standings')}>VER CLASSIFICAÇÃO</button>
          <button className="btn btn-cream" type="button" onClick={() => setScreen('dashboard')}>VOLTAR AO PAINEL</button>
        </div>
      </Panel>
    </ScreenFrame>
  );
}
