import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { SPONSORS } from '@/app/championship';
import { money, pad2, signedMoney } from '@/app/presentation';

const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN'];

export function FinanceScreen() {
  const team = useAppStore((s) => s.save.team);
  const season = useAppStore((s) => s.save.season);

  const income = team.sponsorsIncome + team.prizeMoney;
  const expenses = team.partsCost + team.salaries;
  const net = income - expenses;
  const history = season.history.slice(-6);
  const perRoundCost = history.length ? expenses / history.length : 0;
  const slots = MONTHS.map((label, index) => {
    const record = history[history.length - (MONTHS.length - index)];
    return { label, income: record?.prizeMoney ?? 0, expense: record ? perRoundCost : 0 };
  });
  const chartMax = Math.max(1, ...slots.flatMap((slot) => [slot.income, slot.expense]));
  const lastPrize = history[history.length - 1]?.prizeMoney ?? 0;
  const nextEntry = season.calendar.find((entry) => entry.round === season.round && !entry.completed);
  const nextTrack = nextEntry ? getTrackById(nextEntry.trackId) : undefined;
  const budgetTotal = Math.max(income, team.cash);
  const usedPct = budgetTotal > 0 ? Math.min(100, Math.round((expenses / budgetTotal) * 100)) : 0;
  const reserve = Math.max(0, Math.round(team.cash * 0.15));
  const swing = team.cash > 0 ? Math.round((net / team.cash) * 100) : 0;

  return (
    <ScreenFrame
      eyebrow="ORÇAMENTO / RECEITAS E DESPESAS"
      title="Finanças da equipe"
      tags={<Tag tone="navy">SALDO / {money(team.cash)}</Tag>}
      footerLeft={`F1 CLASS • TEMPORADA ${season.year} • LIVRO CAIXA`}
      footerRight="CONTAS / ATUALIZADAS"
    >
      <div className="finance-layout">
        <div className="stack tight">
          <div className="balance-card">
            <span className="balance-k">SALDO DISPONÍVEL</span>
            <span className="balance-v">{money(team.cash)}</span>
            <div className="balance-net">
              <strong>{signedMoney(net)}</strong>
              <span>resultado líquido da temporada</span>
              {net !== 0 ? <em className={net < 0 ? 'neg' : undefined}>{net > 0 ? '↑' : '↓'} {Math.abs(swing)}%</em> : null}
            </div>
          </div>

          <div className="finance-metrics">
            <div className="finance-metric">
              <span className="finance-k">ENTRADAS / TEMPORADA</span>
              <span className="finance-v green">+{money(income)}</span>
              <span className="finance-note">Patrocínio + prêmio</span>
            </div>
            <div className="finance-metric">
              <span className="finance-k">DESPESAS / TEMPORADA</span>
              <span className="finance-v red">{signedMoney(-expenses)}</span>
              <span className="finance-note">Peças + folha</span>
            </div>
            <div className="finance-metric">
              <span className="finance-k">PRÊMIO DE CHEGADA</span>
              <span className="finance-v">+{money(lastPrize)}</span>
              <span className="finance-note">Bônus por resultado</span>
            </div>
          </div>

          <Panel title="FLUXO DE CAIXA / ÚLTIMOS 6 MESES" right={<Tag tone="soft">{season.year} SEASON</Tag>}>
            <div className="flow-legend">
              <Tag tone="green">RECEITAS</Tag>
              <Tag tone="red">DESPESAS</Tag>
              <span className="flow-legend-note">valores por mês / $ mil</span>
            </div>
            <div className="flow-chart">
              <div className="flow-grid" aria-hidden="true" />
              <div className="flow-bars">
                {slots.map((slot) => (
                  <div className="flow-month" key={slot.label}>
                    <div className="flow-bar-pair">
                      <span className="flow-bar income" style={{ height: `${Math.max(2, (slot.income / chartMax) * 100)}%` }} />
                      <span className="flow-bar expense" style={{ height: `${Math.max(2, (slot.expense / chartMax) * 100)}%` }} />
                    </div>
                    <span className="flow-m">{slot.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="MOVIMENTAÇÕES / TEMPORADA" right={<Tag tone="soft">{season.year} SEASON</Tag>}>
            <div className="ledger-list">
              <LedgerRow label="PRÊMIOS DE CORRIDA" value={`+${money(team.prizeMoney)}`} positive />
              <LedgerRow label="RECEITA DE PATROCÍNIO" value={`+${money(team.sponsorsIncome)}`} positive />
              <LedgerRow label="PEÇAS E MATERIAIS" value={signedMoney(-team.partsCost)} />
              <LedgerRow label="SALÁRIOS E EQUIPE" value={signedMoney(-team.salaries)} />
              <LedgerRow label="RESULTADO LÍQUIDO" value={signedMoney(net)} positive={net >= 0} strong />
            </div>
          </Panel>
        </div>

        <div className="stack tight">
          <Panel title="PATROCINADORES ATIVOS" right={<Tag tone="soft">{season.year} SEASON</Tag>}>
            {SPONSORS.map((sponsor) => (
              <div className="sponsor-row" key={sponsor.name}>
                <div className="sponsor-copy">
                  <span className="sponsor-name">{sponsor.name}</span>
                  <span className="sponsor-meta">{sponsor.role} • {sponsor.status}</span>
                </div>
                <span className="sponsor-value">+{money(sponsor.value)}</span>
              </div>
            ))}
            <Tag tone="yellow" className="next-gp">PRÓXIMO PAGAMENTO / APÓS {nextTrack?.name.toUpperCase() ?? 'A ETAPA'}</Tag>
          </Panel>

          <Panel title="ORÇAMENTO DA TEMPORADA" right={<Tag tone="soft">{season.year} SEASON</Tag>}>
            <div className="budget-block">
              <div className="budget-labels">
                <span className="finance-k">ORÇAMENTO TOTAL</span>
                <span className="budget-total">{money(budgetTotal)}</span>
              </div>
              <div className="budget-bar" aria-hidden="true"><span style={{ width: `${usedPct}%` }} /></div>
              <span className="budget-note">{usedPct}% comprometido • {100 - usedPct}% livre</span>
            </div>
            <span className="finance-k">RESERVA PARA P&D</span>
            <span className="budget-reserve">{money(reserve)}</span>
            <Tag tone="cream" className="next-gp">DESPESAS PREVISTAS / {pad2(Math.max(1, season.calendar.length - history.length))} ETAPAS</Tag>
          </Panel>

          <Panel title="PRÓXIMA ENTRADA" right={<Tag tone="soft">{season.year} SEASON</Tag>}>
            <span className="payout-name">{nextTrack ? `Prêmio de ${nextTrack.name}` : 'Temporada encerrada'}</span>
            <span className="payout-note">+{money(50000)} se a equipe vencer a próxima etapa</span>
            <Tag tone="yellow" className="next-gp">PREVISÃO / RODADA {pad2(season.round)}</Tag>
          </Panel>
        </div>
      </div>
    </ScreenFrame>
  );
}

function LedgerRow({ label, value, positive, strong }: { label: string; value: string; positive?: boolean; strong?: boolean }) {
  return (
    <div className={`expense-row${strong ? ' strong' : ''}`}>
      <span>{label}</span>
      <span className={positive ? 'pos' : undefined}>{value}</span>
    </div>
  );
}
