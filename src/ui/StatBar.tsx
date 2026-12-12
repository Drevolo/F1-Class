interface StatBarProps {
  label: string;
  value: number;
  max?: number;
  color?: 'brass' | 'green' | 'red' | 'amber';
  showValue?: string;
}

export function StatBar({ label, value, max = 1, color = 'brass', showValue }: StatBarProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="statbar">
      <div className="statbar-row">
        <span className="statbar-label" title={label}>{label}</span>
        <span className="statbar-value">{showValue ?? `${pct.toFixed(0)}%`}</span>
      </div>
      <div className="statbar-track" aria-hidden="true">
        <div className={`statbar-fill statbar-${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
