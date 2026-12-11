import type { DynoCurve } from '@/game/types';

interface DynoChartProps {
  curve: DynoCurve;
}

export function DynoChart({ curve }: DynoChartProps) {
  const w = 640;
  const h = 280;
  const pad = { l: 45, r: 20, t: 15, b: 30 };
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;

  const maxRpm = Math.max(...curve.points.map((p) => p.rpm), 1);
  const maxPower = Math.max(curve.peakPowerCv, 1);
  const maxTorque = Math.max(curve.peakTorqueNm, 1);
  const yMax = Math.max(maxPower, maxTorque) * 1.1;

  const x = (rpm: number) => pad.l + (rpm / maxRpm) * innerW;
  const y = (v: number) => pad.t + innerH - (v / yMax) * innerH;

  const powerPath = toPath(curve.points.map((p) => [x(p.rpm), y(p.powerCv)]));
  const torquePath = toPath(curve.points.map((p) => [x(p.rpm), y(p.torqueNm)]));

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  return (
    <svg className="dyno-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Curva de potência e torque">
      <rect x={0} y={0} width={w} height={h} fill="transparent" />
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#3a342c" strokeDasharray="3 3" />
          <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#a89e8c">{t}</text>
        </g>
      ))}
      <line x1={pad.l} x2={pad.l} y1={pad.t} y2={h - pad.b} stroke="#6b5a3a" />
      <line x1={pad.l} x2={w - pad.r} y1={h - pad.b} y2={h - pad.b} stroke="#6b5a3a" />
      <path d={powerPath} fill="none" stroke="#c9a86a" strokeWidth="2" />
      <path d={torquePath} fill="none" stroke="#6a9a5a" strokeWidth="2" />
      <text x={w / 2} y={h - 4} textAnchor="middle" fontSize="10" fill="#a89e8c">RPM</text>
      <g transform={`translate(${w - pad.r - 120}, ${pad.t + 8})`}>
        <line x1={0} x2={16} y1={0} y2={0} stroke="#c9a86a" strokeWidth="2" />
        <text x={20} y={3} fontSize="10" fill="#e8e0d0">Potência (cv)</text>
        <line x1={0} x2={16} y1={14} y2={14} stroke="#6a9a5a" strokeWidth="2" />
        <text x={20} y={17} fontSize="10" fill="#e8e0d0">Torque (Nm)</text>
      </g>
    </svg>
  );
}

function toPath(points: Array<[number, number]>): string {
  if (points.length === 0) return '';
  return points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
}
