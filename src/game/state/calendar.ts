import { TRACKS } from '@/game/data/tracks';
import type { SeasonCalendarEntry } from '@/game/types';

export function createDefaultCalendar(): SeasonCalendarEntry[] {
  // Two return fixtures give a 12-round championship on the ten circuits.
  return [...TRACKS, TRACKS[1], TRACKS[0]].map((t, i) => ({ round: i + 1, trackId: t.id, completed: false }));
}
