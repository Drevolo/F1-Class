import { live, board, pitAt, pitExit } from '@/game/sim/timing';
import type { Entry } from '@/game/sim/timing';

export type VisualMode = 'race' | 'qualifying' | 'grid' | 'ready';

export interface PlacementMemory {
  s: number;
  target: number;
  lane: number;
  side: number;
}

export type CarPlacement = ReturnType<typeof live>[number] & {
  rank: number;
  p: number;
  hide: boolean;
  s: number;
  target: number;
  lane: number;
  side: number;
};

const ease = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};

/**
 * Maps live race timing onto arc distances and two lanes so the visual order
 * on the circuit follows the leaderboard: rank N is always drawn ahead of
 * rank N+1, with side-by-side cars separated laterally instead of pushed back.
 */
export function placeCars(
  entries: Entry[],
  clock: number,
  previous: Map<string, PlacementMemory>,
  distance: (u: number) => number,
  mode: VisualMode,
): CarPlacement[] {
  const race = mode === 'race';
  const quali = mode === 'qualifying';
  const standings = live(entries, race ? clock : 0);
  const attempts = quali ? board(entries, clock) : [];
  const grid = race ? 1 - ease(clock / 46) : 1;
  const gap = 26 + grid;
  const lanes = [Infinity, Infinity];
  let prevS = Infinity;

  return standings.map((t, rank) => {
    const e = entries[t.index];
    const d = attempts.find(q => q.id === t.id);
    const p = d ? d.progress : t.progress;
    const hide = t.out || !!(d && (d.count === 3 || clock < e.start));
    const start = 14 + 16 * t.index;
    const first = e.times[0];
    const initial = race
      ? distance(-(first.delay ?? 0) / (first.lapTime - first.pit - (first.delay ?? 0)))
      : 0;
    const target = d ? distance(d.count + p)
      : race ? distance(t.done + p) - grid * (start + initial)
      : -start;
    const old = previous.get(t.id);
    let lane = race ? (old?.lane ?? rank % 2) : t.index % 2;
    let s = target;

    if (race) {
      const room = (l: number) => lanes[l] === Infinity || lanes[l] >= target + gap;
      if (!room(lane)) {
        const other = 1 - lane;
        if (room(other)) lane = other;
        else if (lanes[other] > lanes[lane]) lane = other;
      }
      // Keep strict timing order and avoid overlapping cars in the same lane.
      s = Math.min(target, prevS - 3, lanes[lane] - gap);
      const ramp = t.inPit ? Math.min(1, (p - pitAt) / .016, (pitExit - p) / .016) : 0;
      if (!t.inPit || ramp >= .58) lanes[lane] = s;
      prevS = s;
    }

    const shift = old ? Math.max(0, s - old.s) / 45 : 1;
    const side = old ? Math.max(old.side - shift, Math.min(lane, old.side + shift)) : lane;
    previous.set(t.id, { s, target, lane, side });
    return { ...t, p, hide, rank: rank + 1, s, target, lane, side };
  });
}
