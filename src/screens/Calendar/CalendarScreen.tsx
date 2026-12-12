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
            const isNext = !entry.completed && entry.round === season.round;
            const label = entry.completed ? 'CONCLUÍDA' : isNext ? 'PRÓXIMA' : 'AGENDADA';
            const tone = entry.completed ? 'green' : isNext ? 'red' : 'soft';
            return (
              <button
                key={entry.round}
                type="button"
                className={`dtable-row cols-calendar dtable-row-btn${isNext ? ' active' : ''}`}
                onClick={() => setScreen(isNext ? 'race' : 'standings')}
              >
                <span className="round-no">{pad2(entry.round)}</span>
                <span className="name">{track?.name ?? entry.trackId}</span>
                <span className="muted">{track?.country ?? '—'}</span>
                <span className="muted">{track?.laps ?? 0}</span>
                <Tag tone={tone}>{label}</Tag>
              </button>
            );
          })}
        </div>
      </Panel>
    </ScreenFrame>
  );
}
