import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '@/game/state/save';
import { simulateTeam, plan } from '@/game/sim/teamRace';
import { live } from '@/game/sim/timing';
import { placeCars, type PlacementMemory } from '@/screens/Race/layout';

const distance = (u: number) => u * 3000;

describe('posicionamento visual na corrida', () => {
  it('mantém a ordem dos carros no circuito igual ao placar durante toda a prova', () => {
    const result = simulateTeam(createDefaultSave(7), plan(), plan('duro'));
    const positions = new Map<string, PlacementMemory>();
    let inversions = 0, misranked = 0, maxLag = 0;

    for (let clock = 0; clock <= result.finish; clock += 2) {
      const placed = placeCars(result.entries, clock, positions, distance, 'race');
      const byS = [...placed].sort((a, b) => b.s - a.s);
      const timing = live(result.entries, clock);
      const visualRank = new Map(byS.map((car, i) => [car.id, i + 1]));
      const timingRank = new Map(timing.map((car, i) => [car.id, i + 1]));

      if (placed.length !== timing.length) misranked++;
      for (const car of placed) {
        if (car.rank !== timingRank.get(car.id)) misranked++;
        if (visualRank.get(car.id) !== timingRank.get(car.id)) inversions++;
        maxLag = Math.max(maxLag, car.target - car.s);
      }
    }
    expect(misranked).toBe(0);
    expect(inversions).toBe(0);
    expect(maxLag).toBeLessThan(200);
  });

  it('preserva o grid de largada e as tentativas de classificação', () => {
    const q = simulateTeam(createDefaultSave(7), plan(), plan('duro')).qualifying;
    const grid = placeCars(q.entries, 0, new Map(), distance, 'grid');
    const byS = [...grid].sort((a, b) => b.s - a.s);
    expect(byS.every((car, i) => car.index === i)).toBe(true);

    const attempts = placeCars(q.entries, q.duration * 0.5, new Map(), distance, 'qualifying');
    expect(attempts.some((car) => !car.hide && car.s > 0)).toBe(true);
  });
});
