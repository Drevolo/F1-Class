import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { contracts, payroll } from '@/game/sim/economy';
import { money, pad2, signedMoney } from '@/app/presentation';



export function FinanceScreen() {
  const team = useAppStore((s) => s.save.team);
  const season = useAppStore((s) => s.save.season);

  const income = team.sponsorsIncome + team.prizeMoney;
  const expenses = team.partsCost + team.salaries + (team.researchCost ?? 0);
  const net = income - expenses;
  const history = season.history.slice(-6);
  const slots = history.map(record=>({label:'GP '+pad2(record.round),income:record.income ?? record.prizeMoney,expense:record.expense ?? 0}));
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
        <Panel title="PATROCINADORES" className="finance-sponsors">
          {contracts.map(c=>
            <button key={c.name} aria-pressed={team.sponsor===c.name} className={'deal '+(team.sponsor===c.name?'signed':'')} onClick={()=>{
              useAppStore.getState().signSponsor(c.name);
            }}><b>{c.name} {team.sponsor===c.name?' • ATIVO':' • ESCOLHER'}</b> {money(c.base)} por GP {c.bonus?' + '+money(c.bonus)+' até P'+c.target:''}</button>)}
          <span className="hint">Escolha ou troque o patrocinador antes da largada. O bônus usa o melhor resultado da dupla. Sem contrato, a equipe não recebe patrocínio. Folha por etapa: {money(payroll)}.</span>
        </Panel>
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
          <Tag tone="yellow" className="next-gp">{nextTrack?'PREVISÃO / RODADA '+pad2(season.round):'FIM DA TEMPORADA'}</Tag>
        </Panel>

        <Panel title="FLUXO DE CAIXA / ÚLTIMAS 6 ETAPAS" className="finance-bars">
          <div className="cashflow-chart">
            {!slots.length && <span>O gráfico começa após a primeira prova.</span>}{slots.map((slot) => (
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
            <Row sign="down" type="PESQUISA" category="P&D" value={money(-(team.researchCost??0))}/>
            <Row sign="down" type="SALÁRIOS E EQUIPE" category="Operações" value={`-${money(team.salaries)}`} />
            <Row sign={net >= 0 ? 'up' : 'down'} type="RESULTADO LÍQUIDO" category="Temporada" value={signedMoney(net)} />
          </div>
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
