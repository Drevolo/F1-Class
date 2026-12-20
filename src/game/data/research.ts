import type { PartSpec } from '@/game/types';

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
  requirement?: string;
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
  { id: 'liga', title: 'Bloco de liga leve', sub: 'ENGINE / BLOCK', x: 16, y: 20, durationDays: 3, cost: 18500, requirement: 'Bancada livre', effect: 'Bloco: -8% desgaste, +20°C margem térmica, +2% confiabilidade.', description: 'Reduz peso do motor e melhora a resposta em curvas rápidas. Exige teste de resistência após instalação.' },
  { id: 'fluxo', title: 'Cabeçote de fluxo', sub: 'ENGINE / HEAD', x: 42, y: 20, durationDays: 2, cost: 12000, effect: 'Cabeçote: +6% potência, +4% torque.', description: 'Melhora a passagem de gases e libera potência em alta rotação sem aumentar o consumo.' },
  { id: 'turbo', title: 'Turbo variável', sub: 'ENGINE / BOOST', x: 68, y: 20, durationDays: 6, cost: 32000, requirement: 'Cabeçote de fluxo', effect: 'Turbo: +0.2 bar de teto, +6% potência/torque (quando equipado).', description: 'Permite pressão de turbo adaptativa, reduzindo o lag em saídas de curva.' },
  { id: 'injecao', title: 'Injeção eletrônica', sub: 'ENGINE / ECU', x: 28, y: 52, durationDays: 2, cost: 10500, effect: 'ECU/Admissão: +4% potência, +3% torque, resposta mais limpa.', description: 'Mapa de injeção mais preciso, com leitura de sensores em tempo real.' },
  { id: 'escape', title: 'Escape leve', sub: 'ENGINE / EXHAUST', x: 52, y: 52, durationDays: 2, cost: 7800, requirement: 'Bloco de liga leve', effect: 'Escape: +5% potência, -5% desgaste.', description: 'Coletor de parede fina que alivia peso e melhora a evacuação dos cilindros.' },
  { id: 'pistao', title: 'Pistão forjado', sub: 'ENGINE / PISTON', x: 78, y: 52, durationDays: 4, cost: 21000, requirement: 'Turbo variável', effect: 'Pistões: +40°C limite, +8% confiabilidade, +0.2 bar tolerância.', description: 'Suporta pressões maiores de turbo e temperaturas extremas de qualificação.' },
  { id: 'virabrequim', title: 'Virabrequim billet', sub: 'ENGINE / CRANK', x: 52, y: 84, durationDays: 5, cost: 26500, requirement: 'Escape leve', effect: 'Virabrequim: +400 rpm limite, +6% confiabilidade.', description: 'Peça usinada de alta resistência para regimes de rotação elevados.' },
];

export const RESEARCH_EDGES: Array<[string,string]> = RESEARCH_DEFS.flatMap(node=>{
  const parent=RESEARCH_DEFS.find(d=>d.title===node.requirement);
  return parent ? [[parent.id,node.id] as [string,string]] : [];
});

export const DEFAULT_RESEARCH_PROGRESS: Record<string, ResearchProgress> = {
};

export function buildResearchNodes(progressById: Record<string, ResearchProgress>): ResearchNode[] {
  return RESEARCH_DEFS.map((def) => {
    const progress = progressById[def.id];
    const done = progress?.status === 'done' || (progress?.progress ?? 0) >= 100;
    const active = progress?.status === 'active' && !done;
    const unlocked = done || active || !def.requirement || isRequirementDone(def.requirement, progressById);
    const state: ResearchState = done ? 'done' : active ? 'active' : unlocked ? 'available' : 'locked';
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
  return { powerPct, torquePct, wearPct, reliabilityPct };
}

/**
 * Applies completed P&D bonuses to installed part specs.
 * Returns new spec objects (never mutates inputs). Pure/deterministic.
 */
export function applyResearchBonuses(specs: PartSpec[], progressById: Record<string, ResearchProgress>): PartSpec[] {
  if (!specs.length) return specs;
  const done = (id: string) => isResearchDone(progressById, id);
  const anyDone = RESEARCH_DEFS.some((d) => done(d.id));
  if (!anyDone) return specs;

  return specs.map((s) => {
    let spec = s;
    const mod = (patch: Partial<PartSpec>) => { spec = { ...spec, ...patch }; };

    if (done('liga') && s.slot === 'block') {
      mod({
        baseWear: s.baseWear * 0.92,
        tempMaxC: s.tempMaxC + 20,
        reliability: Math.min(0.999, s.reliability + 0.02),
        weightKg: Math.max(1, s.weightKg * 0.94),
      });
    }
    if (done('fluxo') && s.slot === 'head') {
      mod({
        basePower: spec.basePower * 1.06,
        baseTorque: spec.baseTorque * 1.04,
      });
    }
    if (done('turbo') && s.slot === 'turbo' && s.id !== 'turbo-none') {
      mod({
        basePower: spec.basePower * 1.06,
        baseTorque: spec.baseTorque * 1.06,
        boostMax: spec.boostMax > 0 ? spec.boostMax + 0.2 : spec.boostMax,
      });
    }
    if (done('injecao') && (s.slot === 'ecu' || s.slot === 'intake')) {
      mod({
        basePower: spec.basePower * 1.04,
        baseTorque: spec.baseTorque * 1.03,
      });
    }
    if (done('escape') && s.slot === 'exhaust') {
      mod({
        basePower: spec.basePower * 1.05,
        baseWear: spec.baseWear * 0.95,
      });
    }
    if (done('pistao') && s.slot === 'pistons') {
      mod({
        tempMaxC: spec.tempMaxC + 40,
        reliability: Math.min(0.999, spec.reliability + 0.08),
        boostMax: spec.boostMax > 0 ? spec.boostMax + 0.2 : spec.boostMax,
        baseWear: spec.baseWear * 0.96,
      });
    }
    if (done('virabrequim') && s.slot === 'crankshaft') {
      mod({
        rpmLimit: spec.rpmLimit > 0 ? spec.rpmLimit + 400 : spec.rpmLimit,
        reliability: Math.min(0.999, spec.reliability + 0.06),
        baseWear: spec.baseWear * 0.96,
      });
    }
    if(done('cool') && s.slot==='radiator')mod({tempMaxC:spec.tempMaxC*1.12});
    if(done('friction') && ['gearbox','crankshaft'].includes(s.slot))mod({baseWear:spec.baseWear*.85});
    return spec;
  });
}
