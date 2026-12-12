export type ResearchState = 'done' | 'active' | 'locked';

export interface ResearchDef {
  id: string;
  title: string;
  sub: string;
  x: number;
  y: number;
  description: string;
  durationDays: number;
  cost: number;
  requirement?: string;
}

export interface ResearchNode extends ResearchDef {
  state: ResearchState;
  progress: number;
  duration: string;
  investment: string;
}

export interface ResearchProgress {
  status: Exclude<ResearchState, 'locked'>;
  progress: number; // 0-100
}

export const RESEARCH_DEFS: ResearchDef[] = [
  { id: 'liga', title: 'Bloco de liga leve', sub: 'ENGINE / BLOCK', x: 16, y: 20, durationDays: 3, cost: 18500, requirement: 'Bancada livre', description: 'Reduz peso do motor e melhora a resposta em curvas rápidas. Exige teste de resistência após instalação.' },
  { id: 'fluxo', title: 'Cabeçote de fluxo', sub: 'ENGINE / HEAD', x: 42, y: 20, durationDays: 2, cost: 12000, description: 'Melhora a passagem de gases e libera potência em alta rotação sem aumentar o consumo.' },
  { id: 'turbo', title: 'Turbo variável', sub: 'ENGINE / BOOST', x: 68, y: 20, durationDays: 6, cost: 32000, requirement: 'Cabeçote de fluxo', description: 'Permite pressão de turbo adaptativa, reduzindo o lag em saídas de curva.' },
  { id: 'injecao', title: 'Injeção eletrônica', sub: 'ENGINE / ECU', x: 28, y: 52, durationDays: 2, cost: 10500, description: 'Mapa de injeção mais preciso, com leitura de sensores em tempo real.' },
  { id: 'escape', title: 'Escape leve', sub: 'ENGINE / EXHAUST', x: 52, y: 52, durationDays: 2, cost: 7800, requirement: 'Bloco de liga leve', description: 'Coletor de parede fina que alivia peso e melhora a evacuação dos cilindros.' },
  { id: 'pistao', title: 'Pistão forjado', sub: 'ENGINE / PISTON', x: 78, y: 52, durationDays: 4, cost: 21000, requirement: 'Turbo variável', description: 'Suporta pressões maiores de turbo e temperaturas extremas de qualificação.' },
  { id: 'virabrequim', title: 'Virabrequim billet', sub: 'ENGINE / CRANK', x: 52, y: 84, durationDays: 5, cost: 26500, requirement: 'Escape leve', description: 'Peça usinada de alta resistência para regimes de rotação elevados.' },
];

export const RESEARCH_EDGES: Array<[string, string]> = [
  ['liga', 'fluxo'],
  ['fluxo', 'turbo'],
  ['liga', 'injecao'],
  ['fluxo', 'escape'],
  ['turbo', 'pistao'],
  ['injecao', 'virabrequim'],
  ['escape', 'virabrequim'],
];

export const DEFAULT_RESEARCH_PROGRESS: Record<string, ResearchProgress> = {
  liga: { status: 'active', progress: 74 },
  injecao: { status: 'done', progress: 100 },
  fluxo: { status: 'done', progress: 100 },
};

export function buildResearchNodes(progressById: Record<string, ResearchProgress>): ResearchNode[] {
  return RESEARCH_DEFS.map((def) => {
    const progress = progressById[def.id];
    const done = progress?.status === 'done' || (progress?.progress ?? 0) >= 100;
    const active = progress?.status === 'active' && !done;
    const unlocked = done || active || !def.requirement || isRequirementDone(def.requirement, progressById);
    const state: ResearchState = done ? 'done' : active ? 'active' : unlocked ? 'locked' : 'locked';
    const pct = done ? 100 : Math.max(0, Math.min(99, progress?.progress ?? 0));
    return {
      ...def,
      state,
      progress: pct,
      duration: done ? 'CONCLUÍDO' : `${def.durationDays} DIAS`,
      investment: formatUsd(def.cost),
    };
  });
}

function isRequirementDone(requirement: string, progressById: Record<string, ResearchProgress>): boolean {
  const req = RESEARCH_DEFS.find((d) => d.title === requirement);
  if (!req) return true;
  const p = progressById[req.id];
  return p?.status === 'done' || (p?.progress ?? 0) >= 100;
}

export function getResearchNode(nodes: ResearchNode[], id: string): ResearchNode {
  return nodes.find((n) => n.id === id) ?? nodes[0];
}

function formatUsd(value: number): string {
  return '$' + value.toLocaleString('pt-BR');
}
