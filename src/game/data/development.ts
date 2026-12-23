import type { PartSpec } from '../types';
import type { ResearchProgress } from './research';
import { RESEARCH_DEFS } from './research';

export interface Project {
  id: string;
  title: string;
  area: string;
  cost: number;
  days: number;
  needs: string[];
  effect: string;
}

type Row = [string, string, string, number, number, string[], string];

const rows: Row[] = [
  // Térmica
  ['rad', 'Colmeia de alumínio', 'Térmica', 8900, 4, [], 'Libera o radiador de alta capacidade.'],
  ['oil', 'Circuito de óleo', 'Térmica', 9400, 5, [], 'Libera a bomba de alto fluxo.'],
  ['dry', 'Cárter seco', 'Térmica', 18500, 8, ['oil', 'liga'], 'Libera a bomba de cárter seco.'],
  ['cool', 'Dutos de ar', 'Térmica', 23400, 9, ['rad', 'escape'], 'Aumenta em 12% a capacidade de refrigeração.'],
  ['shield', 'Barreira térmica', 'Térmica', 26500, 11, ['cool', 'pistao'], 'Libera pistões de longa duração.'],
  ['alloy', 'Núcleo compacto', 'Térmica', 13000, 5, ['rad'], 'Libera o radiador compacto.'],
  ['water', 'Bomba de água de alto fluxo', 'Térmica', 12000, 5, ['rad'], '+25°C margem térmica no radiador.'],
  ['oilCooler', 'Radiador de óleo', 'Térmica', 15500, 6, ['oil', 'cool'], '+25°C margem térmica no bloco.'],
  ['intercooler', 'Intercooler de placas', 'Térmica', 22500, 8, ['rad', 'port'], '+25°C margem térmica e +3% potência no turbo.'],
  ['ceramic', 'Revestimento cerâmico', 'Térmica', 20500, 8, ['shield', 'cool'], '+15°C margem térmica nas peças do motor.'],
  // Combustão
  ['port', 'Dutos de admissão', 'Combustão', 11400, 5, ['fluxo'], 'Libera os dutos longos e a injeção de corrida.'],
  ['plenum', 'Plenum variável', 'Combustão', 18600, 8, ['port', 'injecao'], 'Libera o plenum de volume variável.'],
  ['ecu', 'Mapas de ignição', 'Combustão', 14500, 6, ['injecao'], 'Libera a ignição programável.'],
  ['twin', 'Turbinas paralelas', 'Combustão', 31500, 10, ['turbo', 'oil'], 'Libera o biturbo de corrida.'],
  ['low', 'Rotor de baixa inércia', 'Combustão', 14200, 6, ['turbo'], 'Libera o turbo de baixa inércia.'],
  ['boost', 'Pressão de classificação', 'Combustão', 38800, 13, ['twin', 'ecu', 'cool'], 'Libera o turbo de classificação.'],
  ['fuelMap', 'Mapas de combustão', 'Combustão', 14000, 6, ['ecu'], '+3% potência em todos os regimes.'],
  ['injectors', 'Bicos de alta vazão', 'Combustão', 17500, 6, ['injecao', 'port'], '+4% torque na admissão.'],
  ['wastegate', 'Wastegate eletrônica', 'Combustão', 26000, 8, ['boost', 'ecu'], '-5% desgaste no turbo.'],
  ['exhaustTitanium', 'Escape de titânio', 'Combustão', 29000, 9, ['escape', 'titanium'], '+4% potência e -5% desgaste no escape.'],
  // Mecânica
  ['valves', 'Molas reforçadas', 'Mecânica', 16000, 7, ['fluxo', 'liga'], 'Libera cabeçotes de competição e de endurance.'],
  ['forged', 'Pistões de classificação', 'Mecânica', 24500, 9, ['pistao', 'ecu'], 'Libera o conjunto de pistões de classificação.'],
  ['light', 'Balanceamento dinâmico', 'Mecânica', 23000, 8, ['virabrequim', 'dry'], 'Libera o virabrequim aliviado.'],
  ['six', 'Transmissão de seis marchas', 'Mecânica', 18500, 7, ['liga'], 'Libera a caixa reforçada de seis marchas.'],
  ['friction', 'Redução de atrito', 'Mecânica', 34000, 12, ['six', 'virabrequim'], 'Reduz em 15% o desgaste da transmissão e do virabrequim.'],
  ['titanium', 'Ligas de titânio', 'Mecânica', 24000, 8, ['liga', 'valves'], '-8% peso em bielas e virabrequim.'],
  ['bearings', 'Mancais de precisão', 'Mecânica', 18000, 7, ['virabrequim', 'oil'], '-10% desgaste no virabrequim.'],
  ['carterSeco', 'Cárter seco de corrida', 'Mecânica', 27000, 9, ['dry', 'bearings'], '+300 rpm e +4% confiabilidade na bomba de óleo.'],
  ['clutchRace', 'Embreagem de corrida', 'Mecânica', 19500, 7, ['six'], '-8% desgaste na transmissão.'],
  ['gearbox7', 'Caixa de sete marchas', 'Mecânica', 44000, 12, ['friction', 'six'], '+4% confiabilidade e -8% desgaste na transmissão.'],
  ['pistonsCeramic', 'Pistões revestidos', 'Mecânica', 28000, 9, ['shield', 'forged'], '+30°C margem térmica nos pistões.'],
  ['crankBalance', 'Balanceamento de precisão', 'Mecânica', 22000, 8, ['light', 'bearings'], '+300 rpm no limite do virabrequim.'],
  // Estrutura do carro (demais nós em RESEARCH_DEFS)
  ['freiosVent', 'Freios ventilados', 'Estrutura', 52000, 12, ['freiosCarbono', 'cool'], 'Libera os freios ventilados; +4% aderência, +4% estabilidade.'],
  ['nidAbeille', 'Estrutura nid de abelha', 'Estrutura', 88000, 16, ['carbono', 'tunelVento'], 'Libera o monocoque nid de abelha; +6,5% aderência.'],
  // Aerodinâmica
  ['asasAjustaveis', 'Asas ajustáveis por pista', 'Aerodinâmica', 30000, 9, ['downforce'], '+2% estabilidade nas curvas.'],
  ['bargeboards', 'Bargeboards e vorticistas', 'Aerodinâmica', 20000, 7, ['downforce'], '+1,5% estabilidade em curvas rápidas.'],
  ['aeroMap', 'Mapa aerodinâmico', 'Aerodinâmica', 24000, 8, ['tunelVento', 'telemetria'], '+1% estabilidade, -2% desgaste de pneus.'],
  ['fundoPlano', 'Fundo plano extenso', 'Aerodinâmica', 35000, 10, ['difusor'], '+2% aderência e -1% desgaste.'],
  ['venturis', 'Túneis Venturi', 'Aerodinâmica', 58000, 13, ['difusor', 'carbono'], '+2% aderência nas curvas de alta velocidade.'],
  // Dirigibilidade
  ['pressaoPneus', 'Controle de pressão dos pneus', 'Dirigibilidade', 20000, 7, ['telemetria', 'rubber'], '-3% desgaste de pneus.'],
  ['abs', 'Freios ABS', 'Dirigibilidade', 28000, 8, ['freiosCarbono', 'telemetria'], '+2% estabilidade nas freadadas.'],
  ['treinoPista', 'Treino específico de circuito', 'Dirigibilidade', 16500, 6, ['simulador'], '+1,5% aderência.'],
  ['diferencialAtivo', 'Diferencial eletrônico', 'Dirigibilidade', 46000, 11, ['diferencial', 'controleTracao'], '+2% aderência, +2% estabilidade.'],
  ['engenharia', 'Engenharia de chassis', 'Dirigibilidade', 42000, 12, ['carbono', 'simulador'], '+2% estabilidade, -2% desgaste.'],
  // Infraestrutura
  ['lab', 'Segunda bancada', 'Infraestrutura', 25000, 5, [], 'Permite duas pesquisas simultâneas.'],
  ['lab3', 'Centro de protótipos', 'Infraestrutura', 42000, 12, ['lab', 'valves'], 'Permite três pesquisas simultâneas.'],
  ['lab4', 'Quarta bancada', 'Infraestrutura', 68000, 15, ['lab3', 'tunelVento'], 'Permite quatro pesquisas simultâneas.'],
  ['crew', 'Treino de pit stop', 'Infraestrutura', 16000, 6, [], 'Reduz o tempo de cada parada em dois segundos.'],
  ['pitCrew2', 'Equipe de boxes de elite', 'Infraestrutura', 28000, 9, ['crew'], 'Reduz mais dois segundos cada parada.'],
  ['rubber', 'Gestão dos pneus', 'Infraestrutura', 26000, 10, ['crew', 'rad'], 'Aumenta em 10% a duração dos três compostos.'],
  ['dataCenter', 'Centro de dados', 'Infraestrutura', 48000, 12, ['telemetria', 'lab3'], 'Acelera todas as pesquisas em 10%.'],
  ['windTunnelFull', 'Túnel em escala real', 'Infraestrutura', 75000, 16, ['tunelVento', 'dataCenter'], 'Acelera em mais 10% as pesquisas de Aerodinâmica e Dirigibilidade.'],
];

export const RESEARCH_AREAS = ['Mecânica', 'Combustão', 'Térmica', 'Estrutura', 'Aerodinâmica', 'Dirigibilidade'];
export const AREAS = ['Todos', 'Disponíveis', ...RESEARCH_AREAS, 'Infraestrutura'];

function areaOf(id: string): string {
  const def = RESEARCH_DEFS.find((d) => d.id === id);
  if (def) {
    if (def.sub.startsWith('AERO')) return 'Aerodinâmica';
    if (def.sub.startsWith('STRUCTURE')) return 'Estrutura';
    if (def.sub.startsWith('HANDLING')) return 'Dirigibilidade';
    return 'Mecânica';
  }
  return rows.find((r) => r[0] === id)?.[2] ?? 'Mecânica';
}

export const projects: Project[] = [
  ...RESEARCH_DEFS.map((d) => ({
    id: d.id,
    title: d.title,
    area: areaOf(d.id),
    days: d.durationDays,
    cost: d.cost,
    effect: d.effect,
    needs: d.requires ?? [],
  })),
  ...rows.map(([id, title, area, cost, days, needs, effect]) => ({ id, title, area, cost, days, needs, effect })),
];

export const project = (id: string): Project => projects.find((p) => p.id === id)!;

type Research = Record<string, ResearchProgress>;

export const capacity = (r: Research) =>
  r.lab4?.status === 'done' ? 4 : r.lab3?.status === 'done' ? 3 : r.lab?.status === 'done' ? 2 : 1;

export const activeProjects = (r: Research) => projects.filter((p) => r[p.id]?.status === 'active');

export function reason(p: Project, r: Research, cash: number) {
  const missing = p.needs.filter((id) => r[id]?.status !== 'done');
  if (missing.length) return 'Requer ' + missing.map((id) => project(id)?.title ?? id).join(' + ');
  if (activeProjects(r).length >= capacity(r)) return 'Todas as bancadas estão ocupadas';
  if (cash < p.cost) return 'Saldo insuficiente';
  return '';
}

export const unlock: Record<string, string> = {
  'head-v6t-race': 'valves', 'head-v6t-end': 'valves', 'head-v8na-race': 'valves', 'head-l4t-race': 'valves',
  'pistons-forged': 'pistao', 'pistons-race': 'forged', 'pistons-end': 'shield',
  'crank-billet': 'virabrequim', 'crank-light': 'light',
  'intake-injection-t': 'injecao', 'intake-race-t': 'port', 'intake-na-ram': 'port', 'intake-plenum': 'plenum',
  'turbo-single': 'turbo', 'turbo-end': 'low', 'turbo-twin': 'twin', 'turbo-quali': 'boost',
  'exhaust-race': 'escape',
  'oil-race': 'oil', 'oil-dry': 'dry', 'gearbox-6': 'six', 'radiator-race': 'rad',
  'radiator-light': 'alloy', 'ecu-race': 'ecu',
  'chassis-aluminium': 'monocoque', 'chassis-carbon': 'carbono', 'chassis-honeycomb': 'nidAbeille',
  'susp-torsion': 'suspensao', 'susp-pushrod': 'pushrod', 'susp-active': 'suspAtiva',
  'brakes-carbon': 'freiosCarbono', 'brakes-vent': 'freiosVent',
  'aero-downforce': 'downforce', 'aero-lowdrag': 'lowDrag', 'aero-diffuser': 'difusor', 'aero-active': 'aeroAtiva',
};

export function lock(spec: PartSpec, r: Research, cash: number) {
  const id = unlock[spec.id];
  const errors = [];
  if (id && r[id]?.status !== 'done') errors.push('P&D • ' + (project(id)?.title ?? id));
  if (cash < spec.cost) errors.push('Faltam US$ ' + (spec.cost - cash).toLocaleString('pt-BR'));
  return errors.join(' + ');
}

export function tick(r: Research, days: number) {
  const next = { ...r };
  for (const p of activeProjects(r)) {
    let speed = 1;
    if (r.dataCenter?.status === 'done') speed *= 1.1;
    if (['Aerodinâmica', 'Dirigibilidade'].includes(p.area)) {
      if (r.tunelVento?.status === 'done') speed *= 1.15;
      if (r.windTunnelFull?.status === 'done') speed *= 1.1;
    }
    const pct = Math.min(100, r[p.id].progress + 100 * days * speed / p.days);
    next[p.id] = pct >= 99.9999 ? { status: 'done', progress: 100 } : { status: 'active', progress: pct };
  }
  return next;
}

export const raceDay = (round: number) => 7 + 14 * (round - 1);
