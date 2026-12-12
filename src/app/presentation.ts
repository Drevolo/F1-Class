export const DRIVER_NAME = 'M. Leitner';
export const TEAM_NAME = 'Equipe do Jogador';

export function money(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function signedMoney(value: number): string {
  const sign = value >= 0 ? '+' : '-';
  return `${sign}${money(Math.abs(value))}`;
}

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function formatLap(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '-';
  const min = Math.floor(seconds / 60);
  const sec = seconds - min * 60;
  return `${min}:${sec.toFixed(3).padStart(6, '0')}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateBR(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('pt-BR');
}
