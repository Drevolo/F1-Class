interface DynoGaugeProps {
  title: string;
  value: string;
  unit: string;
  ratio: number;
  limit?: number;
}

export function DynoGauge({ title, value, unit, ratio, limit }: DynoGaugeProps) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const angle = 135 + clamped * 270;
  const max=unit==='rpm'?14:6;
  const ticks=max===14?7:6;
  const redStart=(135+270*Math.min(1,(limit??max*.85)/max))*Math.PI/180;

  return (
    <div className="dyno-gauge">
      <svg viewBox="0 0 120 120" role="img" aria-label={`${title}: ${value} ${unit}`}>
        <circle cx="60" cy="60" r="56" fill="#101522" />
        <circle cx="60" cy="60" r="49" fill="#F7F0E2" stroke="#B9B09F" strokeWidth="1.5" />
        {Array.from({ length: ticks+1 }).map((_, i) => {
          const a = ((135 + (i / ticks) * 270) * Math.PI) / 180;
          return (
            <g key={i}>
              <text x={60+Math.cos(a)*33} y={63+Math.sin(a)*33} textAnchor="middle" fontSize="9" fontWeight="800" fill="#202633">{max*i/ticks}</text>
              <line
              x1={60 + Math.cos(a) * 41}
              y1={60 + Math.sin(a) * 41}
              x2={60 + Math.cos(a) * 47}
              y2={60 + Math.sin(a) * 47}
              stroke={i===ticks?"#ce342a":"#31333A"}
              strokeWidth={2}
            /></g>
          );
        })}
        <path d={`M${60+46*Math.cos(redStart)} ${60+46*Math.sin(redStart)} A46 46 0 0 1 92.53 92.53`} fill="none" stroke="#cb392d" strokeWidth="4"/>
        <line style={{transformOrigin:'60px 60px',transform:'rotate('+angle+'deg)'}} className="dial-hand" x1="60" y1="60" x2="103" y2="60" stroke="#D83A30" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="60" cy="60" r="4.5" fill="#181B22" stroke="#FFF9EC" strokeWidth="1.5" />
        <text x="60" y="47" textAnchor="middle" fontSize="7" fontWeight="700" fill="#181B22">{title}</text>
        <text x="60" y="80" textAnchor="middle" fontSize="14" fontWeight="900" fill="#181B22" fontFamily="Barlow Condensed, sans-serif">
          {value}
        </text>
        <text x="60" y="94" textAnchor="middle" fontSize="7" fontWeight="700" fill="#6B6A66">{unit}</text>
      </svg>
    </div>
  );
}
