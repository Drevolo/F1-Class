import type { EngineConfig } from '@/game/types';
import { createPartInstance } from '@/game/state/engine';

export interface EngineKit {
  id: string;
  name: string;
  description: string;
  config: EngineConfig;
}

function kit(parts: Record<string, string>, afr: number, advanceDeg: number, boostTarget: number, redlineRpm: number): EngineConfig {
  const mapped: Record<string, ReturnType<typeof createPartInstance>> = {};
  for (const [slot, specId] of Object.entries(parts)) {
    mapped[slot] = createPartInstance(specId);
  }
  return { parts: mapped, afr, advanceDeg, boostTarget, redlineRpm };
}

// Kits baseados nos motores da temporada de F1 1985 (regulamento: 1.5L turbo ou 3.0L aspirado)
export const ENGINE_KITS_1985: EngineKit[] = [
  {
    id: 'tag-porsche-v6t',
    name: 'TAG-Porsche TTE PO1 V6T 1.5 (1985)',
    description: 'V6 turbo equilibrado e confiável. Referência de corrida.',
    config: kit({
      block: 'block-v6t', head: 'head-v6t-race', pistons: 'pistons-forged', crankshaft: 'crank-billet',
      intake: 'intake-race-t', turbo: 'turbo-twin', exhaust: 'exhaust-race', ecu: 'ecu-race',
      radiator: 'radiator-race', oilPump: 'oil-race',
    }, 12.6, 28, 2.8, 11200),
  },
  {
    id: 'ferrari-031-2-v6t',
    name: 'Ferrari Tipo 031/2 V6T 1.5 (1985)',
    description: 'V6 turbo agressivo, grande potência, exige gerenciamento térmico.',
    config: kit({
      block: 'block-v6t', head: 'head-v6t-race', pistons: 'pistons-forged', crankshaft: 'crank-billet',
      intake: 'intake-race-t', turbo: 'turbo-twin', exhaust: 'exhaust-race', ecu: 'ecu-race',
      radiator: 'radiator-std', oilPump: 'oil-race',
    }, 12.8, 30, 3.0, 11500),
  },
  {
    id: 'honda-ra165e-v6t',
    name: 'Honda RA165E V6T 1.5 (1985)',
    description: 'V6 turbo moderno, boa resposta e alta rotação.',
    config: kit({
      block: 'block-v6t', head: 'head-v6t-race', pistons: 'pistons-race', crankshaft: 'crank-billet',
      intake: 'intake-race-t', turbo: 'turbo-twin', exhaust: 'exhaust-race', ecu: 'ecu-race',
      radiator: 'radiator-race', oilPump: 'oil-race',
    }, 12.5, 30, 3.2, 12000),
  },
  {
    id: 'renault-ef15-v6t',
    name: 'Renault EF15 V6T 1.5 (1985)',
    description: 'V6 turbo robusto, bom torque em faixa média.',
    config: kit({
      block: 'block-v6t', head: 'head-v6t-stock', pistons: 'pistons-forged', crankshaft: 'crank-stock',
      intake: 'intake-injection-t', turbo: 'turbo-twin', exhaust: 'exhaust-race', ecu: 'ecu-stock',
      radiator: 'radiator-race', oilPump: 'oil-race',
    }, 12.7, 28, 2.6, 11000),
  },
  {
    id: 'bmw-m12-13-l4t',
    name: 'BMW M12/13 L4T 1.5 (1985)',
    description: '4 cilindros turbo brutal. Potência enorme em quali, frágil no limite.',
    config: kit({
      block: 'block-l4t', head: 'head-l4t-race', pistons: 'pistons-race', crankshaft: 'crank-billet',
      intake: 'intake-race-t', turbo: 'turbo-quali', exhaust: 'exhaust-race', ecu: 'ecu-race',
      radiator: 'radiator-race', oilPump: 'oil-race',
    }, 12.2, 32, 3.8, 11500),
  },
  {
    id: 'hart-415t-l4t',
    name: 'Hart 415T L4T 1.5 (1985)',
    description: '4 cilindros turbo compacto, orçamento limitado, confiabilidade modesta.',
    config: kit({
      block: 'block-l4t', head: 'head-l4t-race', pistons: 'pistons-forged', crankshaft: 'crank-stock',
      intake: 'intake-injection-t', turbo: 'turbo-single', exhaust: 'exhaust-stock', ecu: 'ecu-stock',
      radiator: 'radiator-std', oilPump: 'oil-stock',
    }, 12.8, 28, 2.2, 10800),
  },
  {
    id: 'motori-moderni-v6t',
    name: 'Motori Moderni 615-90 V6T 1.5 (1985)',
    description: 'V6 turbo de equipe pequena, pesado mas com potencial.',
    config: kit({
      block: 'block-v6t', head: 'head-v6t-stock', pistons: 'pistons-forged', crankshaft: 'crank-stock',
      intake: 'intake-injection-t', turbo: 'turbo-single', exhaust: 'exhaust-race', ecu: 'ecu-stock',
      radiator: 'radiator-std', oilPump: 'oil-stock',
    }, 12.8, 28, 2.4, 11000),
  },
  {
    id: 'cosworth-dfv-v8na',
    name: 'Ford Cosworth DFV V8 3.0 NA (1985)',
    description: 'V8 aspirado lendário. Sem turbo, confiável, menor potência de reta.',
    config: kit({
      block: 'block-v8na', head: 'head-v8na-sport', pistons: 'pistons-cast', crankshaft: 'crank-stock',
      intake: 'intake-carbs-na', turbo: 'turbo-none', exhaust: 'exhaust-race', ecu: 'ecu-stock',
      radiator: 'radiator-std', oilPump: 'oil-stock',
    }, 13.0, 30, 0, 10500),
  },
];

export function getEngineKitById(id: string): EngineKit | undefined {
  return ENGINE_KITS_1985.find((k) => k.id === id);
}
