import type { ReactNode } from 'react';

interface MetricProps {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  noteTone?: 'green' | 'red' | 'muted';
  compact?: boolean;
  className?: string;
}

export function Metric({ label, value, note, noteTone = 'green', compact, className }: MetricProps) {
  return (
    <div className={`metric${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`}>
      <span className="metric-k">{label}</span>
      <span className="metric-v">{value}</span>
      {note ? <span className={`metric-note ${noteTone}`}>{note}</span> : null}
    </div>
  );
}
