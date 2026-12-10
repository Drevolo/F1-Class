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

export interface SeasonState {
  year: number;
  round: number;
  calendar: SeasonCalendarEntry[];
}
