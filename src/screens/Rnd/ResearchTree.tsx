import { RESEARCH_EDGES, RESEARCH_NODES, getResearchNode, type ResearchNode } from './research';

interface ResearchTreeProps {
  selected: string;
  onSelect: (id: string) => void;
}

export function ResearchTree({ selected, onSelect }: ResearchTreeProps) {
  return (
    <>
      <div className="research-tree">
        <svg className="research-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {RESEARCH_EDGES.map(([from, to]) => {
            const a = getResearchNode(from);
            const b = getResearchNode(to);
            return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#4A566E" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        {RESEARCH_NODES.map((node) => (
          <button
            key={node.id}
            type="button"
            className={`research-node ${node.state}${selected === node.id ? ' selected' : ''}`}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            onClick={() => onSelect(node.id)}
            title={node.description}
          >
            <span className="node-title">{node.title}</span>
            <span className="node-sub">{node.sub}</span>
            <span className="node-state">{stateLabel(node)}</span>
          </button>
        ))}
      </div>
      <div className="tree-legend">
        <span><i className="dot done" />Concluído</span>
        <span><i className="dot active" />Em pesquisa</span>
        <span><i className="dot locked" />Bloqueado</span>
        <span className="tree-legend-hint">Clique em um nó para inspecionar</span>
      </div>
    </>
  );
}

function stateLabel(node: ResearchNode): string {
  if (node.state === 'done') return 'CONCLUÍDO';
  if (node.state === 'active') return `${node.progress}%`;
  return 'BLOQUEADO';
}
