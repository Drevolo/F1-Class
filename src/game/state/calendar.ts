import { TRACKS } from '@/game/data/tracks';
import type { SeasonCalendarEntry } from '@/game/types';

export function createDefaultCalendar(): SeasonCalendarEntry[] {
  return TRACKS.map((t, i) => ({ round: i + 1, trackId: t.id, completed: false }));
}
