export type ResearchState = 'done' | 'active' | 'locked';

export interface ResearchNode {
  id: string;
  title: string;
  sub: string;
  state: ResearchState;
  x: number;
  y: number;
  progress: number;
  description: string;
  duration: string;
  investment: string;
  requirement: string;
}

export const RESEARCH_NODES: ResearchNode[] = [
  {
    id: 'liga', title: 'Bloco de liga leve', sub: 'ENGINE / BLOCK', state: 'active', x: 16, y: 20, progress: 74,
    description: 'Reduz peso do motor e melhora a resposta em curvas rápidas. Exige teste de resistência após instalação.',
    duration: '3 DIAS', investment: '$18.500', requirement: 'Bancada livre',
  },
  {
    id: 'fluxo', title: 'Cabeçote de fluxo', sub: 'ENGINE / HEAD', state: 'done', x: 42, y: 20, progress: 100,
    description: 'Melhora a passagem de gases e libera potência em alta rotação sem aumentar o consumo.',
    duration: 'CONCLUÍDO', investment: '$12.000', requirement: '—',
  },
  {
    id: 'turbo', title: 'Turbo variável', sub: 'ENGINE / BOOST', state: 'locked', x: 68, y: 20, progress: 0,
    description: 'Permite pressão de turbo adaptativa, reduzindo o lag em saídas de curva.',
    duration: '6 DIAS', investment: '$32.000', requirement: 'Cabeçote de fluxo',
  },
  {
    id: 'injecao', title: 'Injeção eletrônica', sub: 'ENGINE / ECU', state: 'done', x: 28, y: 52, progress: 100,
    description: 'Mapa de injeção mais preciso, com leitura de sensores em tempo real.',
    duration: 'CONCLUÍDO', investment: '$10.500', requirement: '—',
  },
  {
    id: 'escape', title: 'Escape leve', sub: 'ENGINE / EXHAUST', state: 'locked', x: 52, y: 52, progress: 0,
    description: 'Coletor de parede fina que alivia peso e melhora a evacuação dos cilindros.',
    duration: '2 DIAS', investment: '$7.800', requirement: 'Bloco de liga leve',
  },
  {
    id: 'pistao', title: 'Pistão forjado', sub: 'ENGINE / PISTON', state: 'locked', x: 78, y: 52, progress: 0,
    description: 'Suporta pressões maiores de turbo e temperaturas extremas de qualificação.',
    duration: '4 DIAS', investment: '$21.000', requirement: 'Turbo variável',
  },
  {
    id: 'virabrequim', title: 'Virabrequim billet', sub: 'ENGINE / CRANK', state: 'locked', x: 52, y: 84, progress: 0,
    description: 'Peça usinada de alta resistência para regimes de rotação elevados.',
    duration: '5 DIAS', investment: '$26.500', requirement: 'Escape leve',
  },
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

export function getResearchNode(id: string): ResearchNode {
  return RESEARCH_NODES.find((n) => n.id === id) ?? RESEARCH_NODES[0];
}
