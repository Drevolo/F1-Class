import type { Track } from '@/game/types';
import raw from './tracks.json';

export type TrackData = Track & { stress: number };
export const TRACKS = raw as TrackData[];

export function getTrackById(id: string): TrackData | undefined {
  return TRACKS.find((t) => t.id === id);
}
