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
  const nextEntry = season.calendar.find((entry) => entry.round === season.round);
  const nextTrack = nextEntry ? getTrackById(nextEntry.trackId) : undefined;

  return (
    <ScreenFrame
      eyebrow="ORÇAMENTO / RECEITAS E DESPESAS"
      title="Finanças da equipe"
      tags={<Tag tone="navy">SALDO / {money(team.cash)}</Tag>}
      footerLeft={`F1 CLASS • TEMPORADA ${season.year} • FINANÇAS`}
      footerRight="LIVRO CAIXA"
    >
      <div className="finance-grid">
        <Panel title="ORÇAMENTO DA TEMPORADA" className="finance-hero">
          <div className="finance-total">
            <span className="finance-total-label">SALDO TOTAL</span>
            <span className="finance-total-value">{money(team.cash)}</span>
            <span className={`finance-total-net${net >= 0 ? ' up' : ' down'}`}>
              <span className="arrow">{net >= 0 ? '▲' : '▼'}</span>
              {signedMoney(net)} resultado líquido da temporada
            </span>
          </div>
        </Panel>

        <Panel title="PRÊMIO DE CHEGADA" className="finance-mini">
          <span className="finance-mini-label">ÚLTIMA CORRIDA</span>
          <span className="finance-mini-value">{money(lastPrize)}</span>
          <span className="finance-mini-note">Bônus por resultado</span>
        </Panel>

        <Panel title="PRÓXIMA ENTRADA" className="finance-mini">
          <span className="finance-mini-label">PRÓXIMA ETAPA</span>
          <span className="finance-mini-value">{nextTrack ? nextTrack.name : '-'}</span>
          <Tag tone="yellow" className="next-gp">PREVISÃO / RODADA {pad2(season.round)}</Tag>
        </Panel>

        <Panel title="FLUXO DE CAIXA / ÚLTIMOS 6 MESES" className="finance-bars">
          <div className="cashflow-chart">
            {slots.map((slot) => (
              <div className="cashflow-col" key={slot.label}>
                <div className="cashflow-bars">
                  <span className="cashflow-bar income" style={{ height: `${(slot.income / chartMax) * 100}%` }} />
                  <span className="cashflow-bar expense" style={{ height: `${(slot.expense / chartMax) * 100}%` }} />
                </div>
                <span className="cashflow-label">{slot.label}</span>
              </div>
            ))}
          </div>
          <div className="chart-legend">
            <span><i className="dot navy" />Receitas</span>
            <span><i className="dot red" />Despesas</span>
            <span className="muted">por etapa / $</span>
          </div>
        </Panel>

        <Panel title="MOVIMENTAÇÕES / TEMPORADA" className="finance-table">
          <div className="dtable">
            <div className="dtable-head cols-finance">
              <span>TIPO</span><span>CATEGORIA</span><span>VALOR</span>
            </div>
            <Row sign="up" type="PRÊMIOS DE CORRIDA" category="Resultado" value={signedMoney(team.prizeMoney)} />
            <Row sign="up" type="RECEITA DE PATROCÍNIO" category="Patrocínio" value={signedMoney(team.sponsorsIncome)} />
            <Row sign="down" type="PEÇAS E MATERIAIS" category="Oficina" value={`-${money(team.partsCost)}`} />
            <Row sign="down" type="SALÁRIOS E EQUIPE" category="Operações" value={`-${money(team.salaries)}`} />
            <Row sign={net >= 0 ? 'up' : 'down'} type="RESULTADO LÍQUIDO" category="Temporada" value={signedMoney(net)} />
          </div>
        </Panel>

        <Panel title="PATROCINADORES" className="finance-sponsors">
          <div className="dtable">
            <div className="dtable-head cols-sponsor">
              <span>EMPRESA</span><span>TIPO</span><span>VALOR</span>
            </div>
            {SPONSORS.map((sponsor) => (
              <div className="dtable-row cols-sponsor" key={sponsor.name}>
                <span className="name">{sponsor.name}</span>
                <span className="muted">{sponsor.type}</span>
                <span className={`money ${sponsor.tone}`}>{sponsor.value}</span>
              </div>
            ))}
          </div>
          <span className="hint">Contratos exibidos como referência visual (MVP). Receitas/despesas reais vêm do livro-caixa.</span>
        </Panel>
      </div>
    </ScreenFrame>
  );
}

function Row({ sign, type, category, value }: { sign: 'up' | 'down'; type: string; category: string; value: string }) {
  return (
    <div className="dtable-row cols-finance">
      <span className={`finance-type ${sign}`}>
        <span className="arrow">{sign === 'up' ? '▲' : '▼'}</span>
        {type}
      </span>
      <span className="muted">{category}</span>
      <span className={`money ${sign}`}>{value}</span>
    </div>
  );
}
