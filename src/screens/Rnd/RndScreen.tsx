import { useMemo, useState } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { ResearchTree } from './ResearchTree';
import { buildResearchNodes, getResearchEffectsSummary, getResearchNode } from '@/game/data/research';
import { useAppStore } from '@/game/state/store';

export function RndScreen() {
  const year = useAppStore((s) => s.save.season.year);
  const research = useAppStore((s) => s.save.research);
  const cash = useAppStore((s) => s.save.team.cash);
  const startResearch = useAppStore((s) => s.startResearch);
  const advanceResearch = useAppStore((s) => s.advanceResearch);
  const [selected, setSelected] = useState('liga');
  const [msg, setMsg] = useState('');

  const nodes = useMemo(() => buildResearchNodes(research), [research]);
  const project = getResearchNode(nodes, selected);
  const active = nodes.find((n) => n.state === 'active');
  const doneCount = nodes.filter((n) => n.state === 'done').length;
  const effects = useMemo(() => getResearchEffectsSummary(research), [research]);

  const statusTone = project.state === 'active' ? 'yellow' : project.state === 'done' ? 'green' : 'soft';
  const statusLabel =
    project.state === 'active'
      ? `PROJETO ATIVO / ${project.progress}%`
      : project.state === 'done'
        ? 'PROJETO CONCLU?DO'
        : 'PROJETO BLOQUEADO';

  const canStart = project.state === 'locked' && !active;
  const canAdvance = project.state === 'active';

  const onAction = () => {
    if (canStart) {
      const res = startResearch(project.id);
      setMsg(res.message);
      return;
    }
    if (canAdvance) {
      const res = advanceResearch(project.id);
      setMsg(res.message);
      return;
    }
    if (project.state === 'done') setMsg('Projeto j? conclu?do e registrado no programa de desenvolvimento.');
    else setMsg(active ? `J? existe um projeto ativo: ${active.title}.` : 'Requisito pendente.');
  };

  return (
    <ScreenFrame
      eyebrow="LABORAT?RIO / TECNOLOGIA DE MOTOR"
      title="Pesquisa e desenvolvimento"
      tags={<Tag tone={statusTone}>{statusLabel}</Tag>}
      footerLeft={`F1 CLASS ? LABORAT?RIO ? TEMPORADA ${year}`}
      footerRight={`CAIXA ${cash.toLocaleString('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}`}
    >
      <div className="split">
        <Panel
          title="?RVORE DE DESENVOLVIMENTO / MOTOR"
          right={<Tag tone="navy">{year} SEASON</Tag>}
        >
          <div className="blueprint">
            <ResearchTree nodes={nodes} selected={selected} onSelect={setSelected} />
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="LABORAT?RIO / PROJETO ATIVO"
            right={<Tag tone="navy">{year} SEASON</Tag>}
          >
            <Tag tone={statusTone}>{project.state === 'active' ? `PESQUISA ${project.progress}%` : statusLabel}</Tag>
            <span className="project-name">{project.title}</span>
            <span className="project-desc">{project.description}</span>
            <span className="hint"><strong>Efeito no carro:</strong> {project.effect}</span>
            <div className="research-progress" aria-hidden="true">
              <span style={{ width: `${project.progress}%` }} />
            </div>
            <div className="project-facts">
              <div className="fact"><span className="fact-k">PRAZO</span><span className="fact-v">{project.duration}</span></div>
              <div className="fact"><span className="fact-k">INVESTIMENTO</span><span className="fact-v">{project.investment}</span></div>
            </div>
            <button
              className="btn btn-primary btn-block"
              type="button"
              disabled={!canStart && !canAdvance}
              onClick={onAction}
            >
              {canAdvance ? 'AVAN?AR PESQUISA (1 DIA)' : canStart ? 'INICIAR PESQUISA' : project.state === 'done' ? 'PROJETO CONCLU?DO' : 'REQUISITOS PENDENTES'}
            </button>
            <span className="hint">{msg || (project.requirement ? `Requisito: ${project.requirement}.` : 'Sem pr?-requisito.')}</span>
          </Panel>

          <Panel title="RECURSOS / LABORAT?RIO" right={<Tag tone="soft">{doneCount} / {nodes.length}</Tag>}>
            <div className="resource-grid">
              <div className="resource-cell"><span className="fact-k">ENGENHEIROS</span><span className="fact-v">4 / 5</span></div>
              <div className="resource-cell"><span className="fact-k">BANCADA</span><span className="fact-v green">DISPON?VEL</span></div>
            </div>
            <div className="capacity-bar" aria-hidden="true"><span style={{ width: `${Math.round((doneCount / nodes.length) * 100)}%` }} /></div>
            <span className="hint">Progresso do programa: {doneCount} de {nodes.length} projetos conclu?dos. Cada avan?o custa 1 dia de trabalho.</span>
            <span className="hint"><strong>B?nus P&amp;D aplicado:</strong> pot?ncia +{effects.powerPct}% ? torque +{effects.torquePct}% ? desgaste -{effects.wearPct}% ? confiab. +{effects.reliabilityPct}%</span>
          </Panel>
        </div>
      </div>
    </ScreenFrame>
  );
}
