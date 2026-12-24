export interface Track {
  id: string;
  name: string;
  country: string;
  laps: number;
  baseTempC: number;
}

export interface SeasonCalendarEntry {
  round: number;
  trackId: string;
  completed: boolean;
}

export interface RaceResultRecord {
  round: number;
  trackId: string;
  position: number; // 0 = DNF
  points: number;
  prizeMoney: number;
  championBonus?: number;
  totalTimeSec: number;
  failed: boolean;
  income?: number;
  partsSales?: number;
  expense?: number;
  stops?: number;
  pair?: {number?:number;laps?:number;grid?:number;best?:number;driver?:string;position:number;points:number;failed:boolean;stops:number;time:number}[];
}

export interface StandingEntry {
  teamId: string;
  name: string;
  points: number;
  wins: number;
}

export interface SeasonState {
  year: number;
  round: number;
  calendar: SeasonCalendarEntry[];
  history: RaceResultRecord[];
  standings: StandingEntry[];
}
