import { getEffectiveStructureSpecs } from '@/game/state/engine';
import type { StructureConfig } from '@/game/types';
import type { ResearchProgress } from '@/game/data/research';
import { isResearchDone } from '@/game/data/research';

/** Effects of chassis setup and P&D technologies on driveability. */
export interface HandlingProfile {
  /** % reduction of lap time from cornering grip and stability. */
  gripPct: number;
  /** % reduction of tyre wear. */
  wearPct: number;
  /** % reduction of lap-time degradation and stress ripple. */
  stabilityPct: number;
  /** Extra seconds saved on every pit stop. */
  pitSeconds: number;
  /** Multiplier on tyre life. */
  tyreLife: number;
}

export const NEUTRAL_HANDLING: HandlingProfile = {
  gripPct: 0,
  wearPct: 0,
  stabilityPct: 0,
  pitSeconds: 0,
  tyreLife: 1,
};

type Bonus = { grip?: number; wear?: number; stability?: number };

/** Technologies that improve driveability independently of installed parts. */
export const HANDLING_RESEARCH: Record<string, Bonus> = {
  suspensao: { grip: 2, wear: 3 },
  direcao: { grip: 2, wear: 2 },
  telemetria: { wear: 3, stability: 2 },
  controleTracao: { wear: 4, stability: 3 },
  diferencial: { grip: 2.5 },
  gestaoPneus: { wear: 5 },
  simulador: { grip: 2, stability: 2 },
  asasAjustaveis: { stability: 2 },
  bargeboards: { stability: 1.5 },
  aeroMap: { stability: 1, wear: 2 },
  fundoPlano: { grip: 2, wear: 1 },
  venturis: { grip: 2 },
  pressaoPneus: { wear: 3 },
  abs: { stability: 2 },
  treinoPista: { grip: 1.5 },
  diferencialAtivo: { grip: 2, stability: 2 },
  engenharia: { stability: 2, wear: 2 },
};

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v * 100) / 100));

export function getHandling(
  structure: StructureConfig | undefined,
  research: Record<string, ResearchProgress>,
): HandlingProfile {
  let grip = 0;
  let wear = 0;
  let stability = 0;

  if (structure) {
    for (const spec of getEffectiveStructureSpecs(structure, research)) {
      grip += spec.gripPct ?? 0;
      wear += spec.wearPct ?? 0;
      stability += spec.stabilityPct ?? 0;
    }
  }
  for (const [id, bonus] of Object.entries(HANDLING_RESEARCH)) {
    if (!isResearchDone(research, id)) continue;
    grip += bonus.grip ?? 0;
    wear += bonus.wear ?? 0;
    stability += bonus.stability ?? 0;
  }

  return {
    gripPct: clamp(grip, 24),
    wearPct: clamp(wear, 40),
    stabilityPct: clamp(stability, 28),
    pitSeconds: (research.crew?.status === 'done' ? 2 : 0) + (research.pitCrew2?.status === 'done' ? 2 : 0),
    tyreLife: research.rubber?.status === 'done' ? 1.1 : 1,
  };
}
