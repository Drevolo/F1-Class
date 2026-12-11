import { Panel } from '@/ui/Panel';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';

export function CalendarScreen() {
  const season = useAppStore((s) => s.save.season);
  const setScreen = useAppStore((s) => s.setScreen);

  return (
    <div>
      <ScreenHeader
        eyebrow="TEMPORADA / AGENDA"
        title={`Calendário ${season.year}`}
        right={<span className="page-tag navy">RODADA {season.round > season.calendar.length ? 'FIM' : `#${String(season.round).padStart(2,'0')}`}</span>}
      />
      <div className="screen-grid single">
        <Panel title={`Calendário ${season.year} - Temporada F1`}>
          <p className="hint">Rodada atual: {season.round > season.calendar.length ? 'Temporada encerrada' : `#${season.round}`}</p>
          <div className="table-wrap"><table className="table">
            <thead>
              <tr><th>#</th><th>Grande Prêmio</th><th>País</th><th>Voltas</th><th>Status</th></tr>
            </thead>
            <tbody>
              {season.calendar.map((e) => {
                const t = getTrackById(e.trackId);
                const isCurrent = e.round === season.round && !e.completed;
                const status = e.completed ? 'Concluída' : isCurrent ? 'Próxima' : 'Pendente';
                return (
                  <tr key={e.round} className={isCurrent ? 'row-current' : undefined}>
                    <td>{e.round}</td>
                    <td>{t?.name ?? e.trackId}</td>
                    <td>{t?.country ?? '-'}</td>
                    <td>{t?.laps ?? '-'}</td>
                    <td><span className={`status-pill ${e.completed ? 'ok' : isCurrent ? 'next' : ''}`}>{status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" type="button" onClick={() => setScreen('race')}>Ir para Corrida</button>
            <button className="btn" type="button" onClick={() => setScreen('standings')}>Ver Classificação</button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
