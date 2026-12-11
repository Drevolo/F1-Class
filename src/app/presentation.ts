export const TEAM_NAME = 'Halcyon';
export const DRIVER_NAME = 'Niklas Leitner';
export const DRIVER_NUMBER = '01';
export const CHASSIS_NAME = 'HALCYON 01';

export const DRIVER_BY_TEAM: Record<string, string> = {
  player: DRIVER_NAME,
  meridian: 'Marek Varga',
  orion: 'Jun Sato',
  mistral: 'Elio Ferran',
  ardent: 'Rafael Duarte',
  vector: 'Clive Mercer',
};

export function money(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(value)).toLocaleString('pt-BR')}`;
}

export function signedMoney(value: number): string {
  if (Math.round(value) === 0) return money(0);
  const prefix = value > 0 ? '+' : '-';
  return `${prefix}$${Math.abs(Math.round(value)).toLocaleString('pt-BR')}`;
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function driverForTeam(teamId: string, fallback: string): string {
  return DRIVER_BY_TEAM[teamId] ?? fallback;
}

export function formatLap(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '—';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;
  return `${minutes}:${seconds.toFixed(3).padStart(6, '0')}`;
}

export function formatShortLap(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '—';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;
  return `${minutes}:${seconds.toFixed(1).padStart(4, '0')}`;
}
