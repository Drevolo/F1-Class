import type { Track } from '@/game/types';
import raw from './tracks.json';

export type TrackData = Track & { stress: number; km:number; terrain:string };
export const TRACKS = raw as TrackData[];

export function getTrackById(id: string): TrackData | undefined {
  return TRACKS.find((t) => t.id === id);
}
