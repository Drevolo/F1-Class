import { Panel } from '@/ui/Panel';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';

export function StandingsScreen() {
  const season = useAppStore((s) => s.save.season);
  const sorted = [...season.standings].sort((a, b) => b.points - a.points || b.wins - a.wins);

  return (
    <div>
      <ScreenHeader
        eyebrow="CAMPEONATO / RESULTADOS"
        title={`Classificação ${season.year}`}
        right={<span className="page-tag navy">PONTOS 9-6-4-3-2-1</span>}
      />
      <div className="screen-grid">
        <Panel title={`Classificação ${season.year}`}>
          <div className="table-wrap"><table className="table">
            <thead>
              <tr><th>Pos</th><th>Equipe</th><th>Pts</th><th>Vit</th></tr>
            </thead>
            <tbody>
              {sorted.map((s, i) => (
                <tr key={s.teamId}>
                  <td>{i + 1}</td>
                  <td>{s.name}</td>
                  <td>{s.points}</td>
                  <td>{s.wins}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <p className="hint">Pontuação 1985: 9-6-4-3-2-1. MVP: classificação do jogador registrada por etapa.</p>
        </Panel>

        <Panel title="Histórico de Corridas">
          {season.history.length === 0 ? (
            <p className="muted">Nenhuma corrida registrada ainda.</p>
          ) : (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>#</th><th>GP</th><th>Pos</th><th>Pts</th><th>Prêmio</th></tr></thead>
              <tbody>
                {season.history.map((h) => {
                  const t = getTrackById(h.trackId);
                  return (
                    <tr key={`${h.round}-${h.trackId}`}>
                      <td>{h.round}</td>
                      <td>{t?.name ?? h.trackId}</td>
                      <td>{h.failed ? 'DNF' : `P${h.position}`}</td>
                      <td>{h.points}</td>
                      <td>${h.prizeMoney.toLocaleString('pt-BR')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          )}
        </Panel>
      </div>
    </div>
  );
}
