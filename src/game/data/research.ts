import type { PartSlot, PartSpec } from '@/game/types';

export type ResearchState = 'done' | 'active' | 'locked' | 'available';

export interface ResearchDef {
  id: string;
  title: string;
  sub: string;
  x: number;
  y: number;
  description: string;
  durationDays: number;
  cost: number;
  /** Human-readable prerequisite label (legacy tree display). */
  requirement?: string;
  /** Prerequisite research IDs. */
  requires?: string[];
  /** Short gameplay effect shown in UI. */
  effect: string;
}

export interface ResearchNode extends ResearchDef {
  state: ResearchState;
  progress: number;
  duration: string;
  investment: string;
}

export interface ResearchProgress {
  status: 'done' | 'active';
  progress: number; // 0-100
}

export const RESEARCH_DEFS: ResearchDef[] = [
  // Motor • base
  { id: 'liga', title: 'Bloco de liga leve', sub: 'ENGINE / BLOCK', x: 10, y: 14, durationDays: 3, cost: 18500, requirement: 'Bancada livre', effect: 'Bloco: -8% desgaste, +20°C margem térmica, +2% confiabilidade.', description: 'Reduz peso do motor e melhora a resposta em curvas rápidas. Exige teste de resistência após instalação.' },
  { id: 'fluxo', title: 'Cabeçote de fluxo', sub: 'ENGINE / HEAD', x: 30, y: 14, durationDays: 2, cost: 12000, effect: 'Cabeçote: +6% potência, +4% torque.', description: 'Melhora a passagem de gases e libera potência em alta rotação sem aumentar o consumo.' },
  { id: 'injecao', title: 'Injeção eletrônica', sub: 'ENGINE / ECU', x: 50, y: 14, durationDays: 2, cost: 10500, effect: 'ECU/Admissão: +4% potência, +3% torque, resposta mais limpa.', description: 'Mapa de injeção mais preciso, com leitura de sensores em tempo real.' },
  { id: 'turbo', title: 'Turbo variável', sub: 'ENGINE / BOOST', x: 70, y: 14, durationDays: 6, cost: 32000, requires: ['fluxo'], requirement: 'Cabeçote de fluxo', effect: 'Turbo: +0.2 bar de teto, +6% potência/torque (quando equipado).', description: 'Permite pressão de turbo adaptativa, reduzindo o lag em saídas de curva.' },
  { id: 'escape', title: 'Escape leve', sub: 'ENGINE / EXHAUST', x: 90, y: 14, durationDays: 2, cost: 7800, requires: ['liga'], requirement: 'Bloco de liga leve', effect: 'Escape: +5% potência, -5% desgaste.', description: 'Coletor de parede fina que alivia peso e melhora a evacuação dos cilindros.' },
  { id: 'pistao', title: 'Pistão forjado', sub: 'ENGINE / PISTON', x: 82, y: 34, durationDays: 4, cost: 21000, requires: ['turbo'], requirement: 'Turbo variável', effect: 'Pistões: +40°C limite, +8% confiabilidade, +0.2 bar tolerância.', description: 'Suporta pressões maiores de turbo e temperaturas extremas de qualificação.' },
  { id: 'virabrequim', title: 'Virabrequim billet', sub: 'ENGINE / CRANK', x: 60, y: 34, durationDays: 5, cost: 26500, requires: ['escape'], requirement: 'Escape leve', effect: 'Virabrequim: +400 rpm limite, +6% confiabilidade.', description: 'Peça usinada de alta resistência para regimes de rotação elevados.' },
  // Motor • evolução
  { id: 'combustao', title: 'Câmara de combustão', sub: 'ENGINE / FLOW', x: 40, y: 34, durationDays: 5, cost: 19800, requires: ['fluxo', 'injecao'], effect: 'Cabeçote: +5% potência, +3% torque.', description: 'Novo desenho de câmara melhora a queima e a enchimento em alta rotação.' },
  { id: 'ignicaoDigital', title: 'Ignição digital', sub: 'ENGINE / ECU', x: 20, y: 34, durationDays: 4, cost: 16500, requires: ['injecao', 'ecu'], effect: 'ECU: +4% potência, -4% desgaste.', description: 'Mapas de avanço por rotação e pressão com correção térmica.' },
  { id: 'valvulasTitanio', title: 'Válvulas de titânio', sub: 'ENGINE / VALVES', x: 90, y: 50, durationDays: 6, cost: 27500, requires: ['fluxo', 'pistao'], effect: 'Cabeçote: +300 rpm, +3% confiabilidade.', description: 'Molas e válvulas mais leves eliminam flutuação em regimes extremos.' },
  // Estrutura do carro
  { id: 'suspensao', title: 'Suspensão independente', sub: 'STRUCTURE / SUSPENSION', x: 10, y: 56, durationDays: 4, cost: 14000, effect: 'Dirigibilidade: +2% aderência, -3% desgaste de pneus.', description: 'Geometria de dupla bandeja que mantém o contato dos pneus em curvas e zebra.' },
  { id: 'monocoque', title: 'Monocoque de alumínio', sub: 'STRUCTURE / CHASSIS', x: 30, y: 56, durationDays: 7, cost: 29000, requires: ['liga', 'suspensao'], effect: 'Libera monocoque de alumínio, +2% estabilidade.', description: 'Estrutura portante mais rígida e leve, base para as asas e freios modernos.' },
  { id: 'pushrod', title: 'Suspensão pushrod', sub: 'STRUCTURE / SUSPENSION', x: 50, y: 56, durationDays: 8, cost: 34000, requires: ['suspensao', 'monocoque'], effect: 'Libera suspensão pushrod, +3% aderência, -4% desgaste.', description: 'Amortecedores montados no chassis reduzem massa não suspensa e melhoram a direção.' },
  { id: 'freiosCarbono', title: 'Freios de carbono', sub: 'STRUCTURE / BRAKES', x: 70, y: 56, durationDays: 7, cost: 31000, requires: ['monocoque'], effect: 'Libera freios de carbono, +2,5% aderência, +3% estabilidade.', description: 'Freada consistente em altas temperaturas, com menor fade e peso.' },
  { id: 'carbono', title: 'Fibra de carbono', sub: 'STRUCTURE / CHASSIS', x: 90, y: 72, durationDays: 11, cost: 54000, requires: ['monocoque', 'pushrod'], effect: 'Libera monocoque de carbono, +5% aderência, +4% estabilidade.', description: 'Laminado de carbono com rigidez torsional muito superior ao alumínio.' },
  { id: 'suspAtiva', title: 'Suspensão ativa', sub: 'STRUCTURE / SUSPENSION', x: 70, y: 86, durationDays: 12, cost: 62000, requires: ['pushrod', 'telemetria'], effect: 'Libera suspensão ativa, +6% aderência, -5% desgaste.', description: 'Ajuste eletrônico da altura e do amortecimento volta a volta.' },
  // Aerodinâmica
  { id: 'tunelVento', title: 'Túnel de vento', sub: 'AERO / FACILITY', x: 10, y: 86, durationDays: 8, cost: 36000, effect: 'Reduz em 15% o tempo de pesquisa em Aerodinâmica e Dirigibilidade.', description: 'Ensaios em escala permitem validar asas e difusores antes de levar à pista.' },
  { id: 'downforce', title: 'Asas de alta carga', sub: 'AERO / WINGS', x: 30, y: 72, durationDays: 6, cost: 24000, requires: ['tunelVento', 'suspensao'], effect: 'Libera asas de alta carga, +3% aderência em curvas.', description: 'Perfis de asa agressivos que aumentam a carga aerodinâmica sem instabilidade.' },
  { id: 'lowDrag', title: 'Perfil de baixo arrasto', sub: 'AERO / DRAG', x: 50, y: 72, durationDays: 6, cost: 26000, requires: ['tunelVento', 'escape'], effect: 'Libera pacote de baixo arrasto, +2,5% aderência, -2% desgaste.', description: 'Reduz a resistência do ar nas retas mantendo equilíbrio nas curvas.' },
  { id: 'difusor', title: 'Difusor e fundo plano', sub: 'AERO / FLOOR', x: 70, y: 72, durationDays: 9, cost: 41000, requires: ['downforce', 'carbono'], effect: 'Libera difusor, +4,5% aderência, +3% estabilidade.', description: 'Extrai ar sob o carro para gerar carga sem acrescentar arrasto.' },
  { id: 'aeroAtiva', title: 'Aerodinâmica ativa', sub: 'AERO / ACTIVE', x: 90, y: 92, durationDays: 12, cost: 68000, requires: ['difusor', 'suspAtiva'], effect: 'Libera aerodinâmica ativa, +6,5% aderência, +4% estabilidade.', description: 'Asas móveis que alternam entre carga máxima e baixo arrasto conforme a pista.' },
  // Dirigibilidade e eletrônica
  { id: 'direcao', title: 'Direção de precisão', sub: 'HANDLING / STEERING', x: 10, y: 72, durationDays: 4, cost: 13500, requires: ['suspensao'], effect: '+2% aderência, -2% desgaste de pneus.', description: 'Caixa de direção mais rápida e precisa, com resposta linear na entrada de curva.' },
  { id: 'telemetria', title: 'Telemetria de pista', sub: 'HANDLING / DATA', x: 30, y: 92, durationDays: 5, cost: 19500, requires: ['injecao', 'direcao'], effect: '-3% desgaste de pneus, +2% estabilidade.', description: 'Registro de canal térmico, pressão e aceleração para ajustar o carro a cada circuito.' },
  { id: 'controleTracao', title: 'Controle de tração', sub: 'HANDLING / ELECTRONICS', x: 50, y: 92, durationDays: 7, cost: 33000, requires: ['telemetria', 'ecu'], effect: '-4% desgaste de pneus, +3% estabilidade.', description: 'Evita patinação na saída de curvas, preservando os compostos e a dirigibilidade.' },
  { id: 'diferencial', title: 'Diferencial autobloqueante', sub: 'HANDLING / DRIVETRAIN', x: 50, y: 44, durationDays: 6, cost: 21500, requires: ['suspensao', 'six'], effect: '+2,5% aderência na saída de curva.', description: 'Distribui torque entre as rodas motrizes conforme a carga de cada lado.' },
  { id: 'gestaoPneus', title: 'Gestão de compostos', sub: 'HANDLING / TYRES', x: 30, y: 44, durationDays: 6, cost: 22500, requires: ['telemetria', 'rubber'], effect: '-5% desgaste de pneus.', description: 'Modelo térmico dos pneus que orienta pressões e janelas de uso de cada composto.' },
  { id: 'simulador', title: 'Simulador de piloto', sub: 'HANDLING / TRAINING', x: 90, y: 34, durationDays: 7, cost: 29000, requires: ['telemetria', 'direcao'], effect: '+2% aderência, +2% estabilidade.', description: 'Treino específico de trajetória e freada com os dados reais do carro.' },
];

export const RESEARCH_EDGES: Array<[string, string]> = RESEARCH_DEFS.flatMap((node) =>
  (node.requires ?? []).map((id) => [id, node.id] as [string, string]),
);

export const DEFAULT_RESEARCH_PROGRESS: Record<string, ResearchProgress> = {};

export function buildResearchNodes(progressById: Record<string, ResearchProgress>): ResearchNode[] {
  return RESEARCH_DEFS.map((def) => {
    const progress = progressById[def.id];
    const done = progress?.status === 'done' || (progress?.progress ?? 0) >= 100;
    const active = progress?.status === 'active' && !done;
    const unlocked = done || active || !(def.requires?.length) || def.requires.every((id) => isRequirementDone(id, progressById));
    const state: ResearchState = done ? 'done' : active ? 'active' : unlocked ? 'available' : 'locked';
    const pct = done ? 100 : Math.max(0, Math.min(99, progress?.progress ?? 0));
    return {
      ...def,
      requirement: def.requirement ?? def.requires?.map((id) => RESEARCH_DEFS.find((d) => d.id === id)?.title).join(' + '),
      state,
      progress: pct,
      duration: done ? 'CONCLUÍDO' : `${def.durationDays} DIAS`,
      investment: formatUsd(def.cost),
    };
  });
}

function isRequirementDone(id: string, progressById: Record<string, ResearchProgress>): boolean {
  const p = progressById[id];
  return p?.status === 'done' || (p?.progress ?? 0) >= 100;
}

export function getResearchNode(nodes: ResearchNode[], id: string): ResearchNode {
  return nodes.find((n) => n.id === id) ?? nodes[0];
}

function formatUsd(value: number): string {
  return '$' + value.toLocaleString('pt-BR');
}

export function isResearchDone(progressById: Record<string, ResearchProgress>, id: string): boolean {
  const p = progressById[id];
  return p?.status === 'done' || (p?.progress ?? 0) >= 100;
}

export interface ResearchEffectsSummary {
  powerPct: number;
  torquePct: number;
  wearPct: number;
  reliabilityPct: number;
}

export function getResearchEffectsSummary(progressById: Record<string, ResearchProgress>): ResearchEffectsSummary {
  let powerPct = 0;
  let torquePct = 0;
  let wearPct = 0;
  let reliabilityPct = 0;
  if (isResearchDone(progressById, 'fluxo')) { powerPct += 6; torquePct += 4; }
  if (isResearchDone(progressById, 'injecao')) { powerPct += 4; torquePct += 3; }
  if (isResearchDone(progressById, 'escape')) { powerPct += 5; wearPct += 5; }
  if (isResearchDone(progressById, 'turbo')) { powerPct += 3; torquePct += 3; }
  if (isResearchDone(progressById, 'liga')) { wearPct += 8; reliabilityPct += 2; }
  if (isResearchDone(progressById, 'pistao')) { reliabilityPct += 4; }
  if (isResearchDone(progressById, 'virabrequim')) { reliabilityPct += 3; }
  if (isResearchDone(progressById, 'combustao')) { powerPct += 5; torquePct += 3; }
  if (isResearchDone(progressById, 'ignicaoDigital')) { powerPct += 4; wearPct += 4; }
  return { powerPct, torquePct, wearPct, reliabilityPct };
}

interface PartBonus {
  slots: PartSlot[];
  powerPct?: number;
  torquePct?: number;
  wearPct?: number;
  reliabilityPct?: number;
  tempMaxC?: number;
  tempMaxPct?: number;
  boostMax?: number;
  rpmLimit?: number;
  weightPct?: number;
}

const PART_BONUSES: Record<string, PartBonus> = {
  liga: { slots: ['block'], wearPct: -8, tempMaxC: 20, reliabilityPct: 2, weightPct: -6 },
  fluxo: { slots: ['head'], powerPct: 6, torquePct: 4 },
  turbo: { slots: ['turbo'], powerPct: 6, torquePct: 6, boostMax: 0.2 },
  injecao: { slots: ['ecu', 'intake'], powerPct: 4, torquePct: 3 },
  escape: { slots: ['exhaust'], powerPct: 5, wearPct: -5 },
  pistao: { slots: ['pistons'], tempMaxC: 40, reliabilityPct: 8, boostMax: 0.2, wearPct: -4 },
  virabrequim: { slots: ['crankshaft'], rpmLimit: 400, reliabilityPct: 6, wearPct: -4 },
  cool: { slots: ['radiator'], tempMaxPct: 12 },
  friction: { slots: ['gearbox', 'crankshaft'], wearPct: -15 },
  combustao: { slots: ['head'], powerPct: 5, torquePct: 3 },
  ignicaoDigital: { slots: ['ecu'], powerPct: 4, wearPct: -4 },
  valvulasTitanio: { slots: ['head'], rpmLimit: 300, reliabilityPct: 3 },
  carterSeco: { slots: ['oilPump'], rpmLimit: 300, reliabilityPct: 4 },
  freiosVent: { slots: ['brakes'], reliabilityPct: 4, wearPct: -10 },
  water: { slots: ['radiator'], tempMaxC: 25 },
  oilCooler: { slots: ['block'], tempMaxC: 25 },
  intercooler: { slots: ['turbo'], tempMaxC: 25, powerPct: 3 },
  ceramic: { slots: ['block', 'head', 'pistons', 'exhaust', 'turbo'], tempMaxC: 15 },
  fuelMap: { slots: ['ecu', 'intake'], powerPct: 3 },
  injectors: { slots: ['intake'], torquePct: 4 },
  wastegate: { slots: ['turbo'], wearPct: -5 },
  exhaustTitanium: { slots: ['exhaust'], powerPct: 4, wearPct: -5 },
  titanium: { slots: ['crankshaft', 'pistons'], weightPct: -8 },
  bearings: { slots: ['crankshaft'], wearPct: -10 },
  clutchRace: { slots: ['gearbox'], wearPct: -8 },
  gearbox7: { slots: ['gearbox'], reliabilityPct: 4, wearPct: -8 },
  pistonsCeramic: { slots: ['pistons'], tempMaxC: 30 },
  crankBalance: { slots: ['crankshaft'], rpmLimit: 300 },
};

/**
 * Applies completed P&D bonuses to installed part specs.
 * Returns new spec objects (never mutates inputs). Pure/deterministic.
 */
export function applyResearchBonuses(specs: PartSpec[], progressById: Record<string, ResearchProgress>): PartSpec[] {
  if (!specs.length) return specs;
  const done = (id: string) => isResearchDone(progressById, id);
  const active = Object.entries(PART_BONUSES).filter(([id]) => done(id));
  if (!active.length) return specs;

  return specs.map((s) => {
    let spec = s;
    const mod = (patch: Partial<PartSpec>) => { spec = { ...spec, ...patch }; };
    for (const [, bonus] of active) {
      if (!bonus.slots.includes(s.slot)) continue;
      mod({
        basePower: spec.basePower * (1 + (bonus.powerPct ?? 0) / 100),
        baseTorque: spec.baseTorque * (1 + (bonus.torquePct ?? 0) / 100),
        baseWear: spec.baseWear * (1 + (bonus.wearPct ?? 0) / 100),
        reliability: Math.min(0.999, spec.reliability + (bonus.reliabilityPct ?? 0) / 100),
        tempMaxC: (spec.tempMaxC + (bonus.tempMaxC ?? 0)) * (1 + (bonus.tempMaxPct ?? 0) / 100),
        boostMax: bonus.boostMax && spec.boostMax > 0 ? spec.boostMax + bonus.boostMax : spec.boostMax,
        rpmLimit: bonus.rpmLimit && spec.rpmLimit < 50000 ? spec.rpmLimit + bonus.rpmLimit : spec.rpmLimit,
        weightKg: spec.weightKg * (1 + (bonus.weightPct ?? 0) / 100),
      });
    }
    return spec;
  });
}
