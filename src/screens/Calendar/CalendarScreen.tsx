import {useState} from 'react';
import {routePath} from '@/game/data/routes';
import {raceDay} from '@/game/data/development';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { pad2 } from '@/app/presentation';

export function CalendarScreen() {
  const [cards,setCards]=useState(true);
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
      <Panel title="CALENDÁRIO / CAMPEONATO MUNDIAL" right={<div className="toolbar">
          <button className="chip" aria-pressed={cards} onClick={()=>setCards(true)}>Circuitos</button>
          <button className="chip" aria-pressed={!cards} onClick={()=>setCards(false)}>Lista</button>
        </div>}>
        <div className={cards?"course-grid":"dtable calendar-table"}>
          <div className="dtable-head cols-calendar">
            <span>#</span><span>GRANDE PRÊMIO</span><span>DIA / PAÍS</span><span>VOLTAS / KM</span><span>STATUS</span>
          </div>
          {season.calendar.map((entry) => {
            const track = getTrackById(entry.trackId);
            const isNext = !entry.completed && entry.round === season.round;
            const r=season.history.find(h=>h.round===entry.round);
            const label = r?.pair?r.pair.map(x=>x.failed?'DNF':'P'+x.position).join(' / '):r ? (r.failed?'DNF':'P'+r.position+' • '+r.points+' pts') : isNext ? 'PRÓXIMA' : 'AGENDADA';
            const tone = entry.completed ? 'green' : isNext ? 'red' : 'soft';
            if(cards)return <button type="button" key={entry.round}
              className={'course-tile'+(isNext?' current':'')}
              onClick={()=>setScreen(isNext||nextRound==='FIM'?'race':'standings')}>
              <span className="course-line"><b>GP {pad2(entry.round)}</b><Tag tone={tone}>{label}</Tag></span>
              <svg aria-hidden="true" viewBox="0 0 1000 440">
                <path d={routePath(entry.trackId)+'Z'} fill="none" stroke="#0c1425" strokeWidth="53"/>
                <path d={routePath(entry.trackId)+'Z'} fill="none" stroke="currentColor" strokeWidth="24"/>
                <path d="M775 354V428" stroke="#ff5037" strokeWidth="36"/>
              </svg>
              <span className="course-copy">
                <strong>{track?.name??entry.trackId}</strong>
                <span>{track?.country} • Dia {raceDay(entry.round)}</span>
                <span>{track?.laps} voltas • {track?.km.toLocaleString('pt-BR')} km • {track?.baseTempC} °C</span>
              </span>
            </button>;
            return (
              <button
                key={entry.round}
                type="button"
                className={`drow cols-calendar dtable-row-btn${isNext ? ' active' : ''}`}
                onClick={() => setScreen(isNext || nextRound==='FIM' ? 'race' : 'standings')}
              >
                <span className="round-no">{pad2(entry.round)}</span>
                <span className="name">{track && <svg aria-hidden="true" width="58" height="26" viewBox="0 0 1000 440" style={{verticalAlign:'middle',marginRight:8}}>
                  <path d={routePath(track.id)+'Z'} fill="none" stroke="currentColor" strokeWidth="34"/>
                </svg>}{track?.name ?? entry.trackId}</span>
                <span className="muted">{raceDay(entry.round)} • {track?.country ?? '—'}</span>
                <span className="muted">{track?.laps ?? 0} • {track?.km.toLocaleString('pt-BR')} km</span>
                <Tag tone={tone}>{label}</Tag>
              </button>
            );
          })}
        </div>
      </Panel>
    </ScreenFrame>
  );
}
