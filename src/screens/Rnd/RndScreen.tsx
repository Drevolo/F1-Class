import { useState } from 'react';
import { ScreenFrame } from '@/ui/ScreenFrame';
import { Panel } from '@/ui/Panel';
import { Tag } from '@/ui/Tag';
import { ResearchTree } from './ResearchTree';
import { getResearchNode } from './research';
import { useAppStore } from '@/game/state/store';

export function RndScreen() {
  const year = useAppStore((s) => s.save.season.year);
  const [selected, setSelected] = useState('liga');
  const [msg, setMsg] = useState('');
  const project = getResearchNode(selected);

  const statusTone = project.state === 'active' ? 'yellow' : project.state === 'done' ? 'green' : 'soft';
  const statusLabel =
    project.state === 'active'
      ? `PROJETO ATIVO / ${project.progress}%`
      : project.state === 'done'
        ? 'PROJETO CONCLUÍDO'
        : 'PROJETO BLOQUEADO';

  return (
    <ScreenFrame
      eyebrow="LABORATÓRIO / TECNOLOGIA DE MOTOR"
      title="Pesquisa e desenvolvimento"
      tags={<Tag tone={statusTone}>{statusLabel}</Tag>}
      footerLeft={`F1 CLASS • LABORATÓRIO • TEMPORADA ${year}`}
      footerRight={statusLabel}
    >
      <div className="split">
        <Panel
          title="ÁRVORE DE DESENVOLVIMENTO / MOTOR"
          right={<Tag tone="navy">{year} SEASON</Tag>}
        >
          <div className="blueprint">
            <ResearchTree selected={selected} onSelect={setSelected} />
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="LABORATÓRIO / PROJETO ATIVO"
            right={<Tag tone="navy">{year} SEASON</Tag>}
          >
            <Tag tone={statusTone}>{project.state === 'active' ? `PESQUISA ${project.progress}%` : statusLabel}</Tag>
            <span className="project-name">{project.title}</span>
            <span className="project-desc">{project.description}</span>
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
              disabled={project.state !== 'active'}
              onClick={() => setMsg('Sistema de P&D ainda é visual (MVP). Efeitos no motor serão ligados em uma próxima etapa.')}
            >
              {project.state === 'active' ? 'ACELERAR PESQUISA' : project.state === 'done' ? 'PROJETO CONCLUÍDO' : 'REQUISITOS PENDENTES'}
            </button>
            <span className="hint">{msg || `Requisito: ${project.requirement}.`}</span>
          </Panel>

          <Panel title="RECURSOS / LABORATÓRIO" right={<Tag tone="soft">2 / 3</Tag>}>
            <div className="resource-grid">
              <div className="resource-cell"><span className="fact-k">ENGENHEIROS</span><span className="fact-v">4 / 5</span></div>
              <div className="resource-cell"><span className="fact-k">BANCADA</span><span className="fact-v green">DISPONÍVEL</span></div>
            </div>
            <div className="capacity-bar" aria-hidden="true"><span style={{ width: '80%' }} /></div>
            <span className="hint">Capacidade do laboratório em 80%. Projetos bloqueados aguardam a peça anterior.</span>
          </Panel>
        </div>
      </div>
    </ScreenFrame>
  );
}
