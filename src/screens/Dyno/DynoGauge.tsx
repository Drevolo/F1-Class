interface DynoGaugeProps {
  title: string;
  value: string;
  unit: string;
  ratio: number;
}

export function DynoGauge({ title, value, unit, ratio }: DynoGaugeProps) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const angle = 135 + clamped * 270;
  const rad = (angle * Math.PI) / 180;
  const nx = 60 + Math.cos(rad) * 35;
  const ny = 60 + Math.sin(rad) * 35;

  return (
    <div className="dyno-gauge">
      <svg viewBox="0 0 120 120" role="img" aria-label={`${title}: ${value} ${unit}`}>
        <circle cx="60" cy="60" r="56" fill="#101522" />
        <circle cx="60" cy="60" r="49" fill="#F7F0E2" stroke="#B9B09F" strokeWidth="1.5" />
        {Array.from({ length: 11 }).map((_, i) => {
          const a = ((135 + (i / 10) * 270) * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={60 + Math.cos(a) * 41}
              y1={60 + Math.sin(a) * 41}
              x2={60 + Math.cos(a) * 47}
              y2={60 + Math.sin(a) * 47}
              stroke="#31333A"
              strokeWidth={i % 5 === 0 ? 2 : 1}
            />
          );
        })}
        <line x1="60" y1="60" x2={nx} y2={ny} stroke="#D83A30" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="60" cy="60" r="4.5" fill="#181B22" stroke="#FFF9EC" strokeWidth="1.5" />
        <text x="60" y="38" textAnchor="middle" fontSize="7" fontWeight="700" fill="#181B22">{title}</text>
        <text x="60" y="82" textAnchor="middle" fontSize="18" fontWeight="900" fill="#181B22" fontFamily="Barlow Condensed, sans-serif">
          {value}
        </text>
        <text x="60" y="94" textAnchor="middle" fontSize="7" fontWeight="700" fill="#6B6A66">{unit}</text>
      </svg>
    </div>
  );
}
