import { Panel } from '@/ui/Panel';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { useAppStore } from '@/game/state/store';

export function FinanceScreen() {
  const team = useAppStore((s) => s.save.team);

  const rows: Array<[string, string]> = [
    ['Equipe', team.teamId],
    ['Saldo em caixa', formatMoney(team.cash)],
    ['Receita de patrocínio', formatMoney(team.sponsorsIncome)],
    ['Prêmios', formatMoney(team.prizeMoney)],
    ['Custos com peças', formatMoney(team.partsCost)],
    ['Salários', formatMoney(team.salaries)],
  ];

  const balance = team.sponsorsIncome + team.prizeMoney - team.partsCost - team.salaries;

  return (
    <div>
      <ScreenHeader
        eyebrow="ADMINISTRAÇÃO / CONTAS"
        title="Finanças da Equipe"
        right={<span className={`page-tag ${balance >= 0 ? 'navy' : 'red'}`}>{balance >= 0 ? 'NO AZUL' : 'DÉFICIT'}</span>}
      />
      <div className="screen-grid single">
        <Panel title="Balanço financeiro" right={<span className="muted">Temporada 1985</span>}>
          <div className="stats" style={{ maxWidth: 520 }}>
            {rows.map(([k, v]) => (
              <div className="stat" key={k}>
                <span className="stat-k">{k}</span>
                <span className="stat-v">{v}</span>
              </div>
            ))}
            <div className="stat">
              <span className="stat-k">Balanço (acumulado)</span>
              <span className="stat-v" style={{ color: balance >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {formatMoney(balance)}
              </span>
            </div>
          </div>
          <p className="hint">Compre peças na Garagem. O teste no dinamômetro desgasta peças; falhas custam desempenho na corrida.</p>
        </Panel>
      </div>
    </div>
  );
}

function formatMoney(value: number): string {
  return `$ ${value.toLocaleString('pt-BR')}`;
}
