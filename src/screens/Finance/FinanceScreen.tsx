import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { useAppStore } from '@/game/state/store';
import { getTrackById } from '@/game/data/tracks';
import { CHAMPION_PRIZE, contracts, nextRaceBudget, offers, payment, prizeFor, payrollBreakdown, playerWins, sponsorWinBonus, WIN_SPONSOR_RATE } from '@/game/sim/economy';
import { money, pad2, signedMoney } from '@/app/presentation';



export function FinanceScreen() {
  const save=useAppStore(s=>s.save);
  const {team,season}=save;
  const {maintenance,afterService}=nextRaceBudget(save);

  const {base,drivers,specialists,total:wages}=payrollBreakdown(save);
  const active=contracts.find(c=>c.name===team.sponsor);
  const wins=playerWins(season.standings);
  const remaining=season.calendar.length-season.round+1;
  const income = team.sponsorsIncome + team.prizeMoney + (team.partsSales ?? 0);
  const expenses = team.partsCost + team.salaries + (team.researchCost ?? 0);
  const net = income - expenses;
  const history = season.history.slice(-6);
  const slots = history.map(record=>({label:'GP '+pad2(record.round),income:record.income ?? record.prizeMoney,expense:record.expense ?? 0}));
  const chartMax = Math.max(1, ...slots.flatMap((slot) => [slot.income, slot.expense]));
  const last=history[history.length - 1];
  const lastPrize = (last?.prizeMoney ?? 0) - (last?.championBonus ?? 0);
  const championMoney = season.history.reduce((sum,r)=>sum+(r.championBonus ?? 0),0);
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
          {active ? <div className="deal signed" style={{gridColumn:'1/-1'}}>
            <b>{active.name} • Em vigor até o GP {pad2(team.sponsorUntil!)}</b>
            <span>{team.sponsorUntil===season.round?"Última prova":(team.sponsorUntil!-season.round+1)+" provas restantes"} • {money(payment(active.name,0,wins))} por GP
              {active.bonus>0 && ' + '+money(active.bonus)+' até P'+active.target}
              {wins>0 && ' (inclui '+money(sponsorWinBonus(active.name,wins))+' por '+wins+' '+(wins===1?'vitória':'vitórias')+')'}</span>
            <span>Saldo previsto após a folha, sem prêmios ou bônus • {money(team.cash+payment(active.name,0,wins)-wages)}</span>
          </div> : offers(season).map(c=>{
            const duration=Math.min(c.duration,remaining);
            return <button key={c.name} className="deal" onClick={()=>useAppStore.getState().signSponsor(c.name)}>
              <b>{c.name}</b>
              <span>{money(payment(c.name,0,wins))} por GP • {duration} {duration===1?'prova':'provas'}</span>
              <span>{c.bonus?'Bônus de '+money(c.bonus)+' até P'+c.target:'Pagamento fixo, sem meta'} • +{Math.round(WIN_SPONSOR_RATE*100)}% do base por vitória na temporada</span>
              <span>Após a folha, sem bônus ou prêmios • {signedMoney(payment(c.name,0,wins)-wages)}</span>
              <strong>Assinar até o GP {pad2(season.round+duration-1)} →</strong>
            </button>;
          })}
          {remaining>0?<div className="payroll-summary">
            <div>{[['Folha por GP',wages],['Base',base],['Pilotos',drivers],['Especialistas',specialists]].map(([label,value])=>
              <span key={label}>{label}<b>{money(Number(value))}</b></span>)}</div>
            <details><summary>Regras de patrocínio e premiação</summary>
              <p>O melhor carro define o bônus de posição. Cada vitória da equipe na temporada acrescenta {Math.round(WIN_SPONSOR_RATE*100)}% do valor base por GP. A equipe tem {wins} {wins===1?'vitória':'vitórias'}.</p>
              <p>O título de pilotos rende {money(CHAMPION_PRIZE)} na última etapa. As ofertas mudam a cada GP. A troca de patrocinador fica disponível ao fim do contrato.</p>
            </details>
          </div>:<span className="hint">Novas propostas na próxima temporada.</span>}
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
          <span className="finance-mini-note">{nextTrack ? `Por carro • P1 ${money(prizeFor(1,season.year))} • P10 ${money(prizeFor(10,season.year))} • P20 ${money(prizeFor(20,season.year))}` : "Último GP"}</span>
        </Panel>

        <Panel title="PREVISÃO DE CAIXA" className="finance-mini">
          {nextTrack ? <>
            <span className="finance-mini-label">{nextTrack.name} • GP {pad2(season.round)}</span>
            <span className="finance-mini-value">{money(afterService)}</span>
            <span className="finance-mini-note">Após a folha e a revisão opcional dos dois carros ({money(maintenance)}). Inclui só o patrocínio garantido.</span>
            {afterService<0 && <Tag tone="red">RISCO DE DÉFICIT</Tag>}
          </> : <span className="finance-mini-label">FIM DA TEMPORADA</span>}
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
            <Row sign="up" type="PRÊMIOS DE CORRIDA" category="Resultado" value={signedMoney(team.prizeMoney-championMoney)} />
            <Row sign="up" type="PRÊMIO DE CAMPEÃO" category="Título" value={signedMoney(championMoney)} />
            <Row sign="up" type="RECEITA DE PATROCÍNIO" category="Patrocínio" value={signedMoney(team.sponsorsIncome)} />
            <Row sign="up" type="VENDA DE PEÇAS" category="Oficina" value={signedMoney(team.partsSales ?? 0)} />
            <Row sign="down" type="PEÇAS E MATERIAIS" category="Oficina" value={`-${money(team.partsCost)}`} />
            <Row sign="down" type="PESQUISA" category="P&D" value={signedMoney(-(team.researchCost??0))}/>
            <Row sign="down" type="FOLHA E LUVAS" category="Operações" value={`-${money(team.salaries)}`} />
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
