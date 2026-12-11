interface DynoPointView {
  rpm: number;
  value: number;
}

interface DynoChartProps {
  points: DynoPointView[];
  color: string;
  label: string;
  unit: string;
}

export function DynoChart({ points, color, label, unit }: DynoChartProps) {
  const w = 350;
  const h = 180;
  const pad = { l: 34, r: 12, t: 16, b: 24 };
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;
  const maxRpm = Math.max(...points.map((p) => p.rpm), 1);
  const minRpm = Math.min(...points.map((p) => p.rpm), 0);
  const maxVal = Math.max(...points.map((p) => p.value), 1) * 1.08;

  const x = (rpm: number) => pad.l + ((rpm - minRpm) / Math.max(1, maxRpm - minRpm)) * innerW;
  const y = (value: number) => pad.t + innerH - (value / maxVal) * innerH;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.rpm).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const area = `${path} L ${x(maxRpm).toFixed(1)} ${(pad.t + innerH).toFixed(1)} L ${pad.l} ${(pad.t + innerH).toFixed(1)} Z`;

  return (
    <svg className="dyno-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <line key={`h${t}`} x1={pad.l} x2={w - pad.r} y1={pad.t + innerH * t} y2={pad.t + innerH * t} stroke="#D6CEBD" strokeWidth="1" />
      ))}
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
        <line key={`v${t}`} x1={pad.l + innerW * t} x2={pad.l + innerW * t} y1={pad.t} y2={pad.t + innerH} stroke="#E1D9CA" strokeWidth="1" />
      ))}
      <line x1={pad.l} x2={w - pad.r} y1={pad.t + innerH} y2={pad.t + innerH} stroke="#181B22" strokeWidth="1.5" />
      <path d={area} fill={color} opacity="0.1" />
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x={pad.l} y={pad.t - 5} fontSize="7" fontWeight="700" fill="#6B6A66">{`${maxVal.toFixed(maxVal < 10 ? 1 : 0)} ${unit}`}</text>
      <text x={pad.l} y={h - 6} fontSize="7" fontWeight="700" fill="#6B6A66">{`${Math.round(minRpm)} RPM`}</text>
      <text x={w - pad.r} y={h - 6} textAnchor="end" fontSize="7" fontWeight="700" fill="#6B6A66">{`${Math.round(maxRpm)} RPM`}</text>
    </svg>
  );
}
