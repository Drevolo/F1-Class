interface PitMapProps {
  lap: number;
  totalLaps: number;
  driver: string;
}

export function PitMap({ lap, totalLaps, driver }: PitMapProps) {
  const ratio = totalLaps > 0 ? Math.max(0, Math.min(1, lap / totalLaps)) : 0;
  const carX = 420 + ratio * 600;
  const label = driver.split(' ').map((part) => part[0]).join('. ');

  return (
    <div className="pit-map">
      <svg viewBox="0 0 1206 380" role="img" aria-label="Mapa do pit lane">
        <rect width="1206" height="380" fill="#646764" />
        <path d="M0 316 H250 Q292 316 316 292 L900 292 Q948 292 962 254 L1206 254" fill="none" stroke="#817D72" strokeWidth="72" />
        <path d="M0 336 H248 Q284 336 306 314 L892 314 Q936 314 950 280 L1206 280" fill="none" stroke="#555A58" strokeWidth="34" />
        <rect x="76" y="42" width="196" height="236" rx="4" fill="#B9AE98" stroke="#181B22" strokeWidth="2" />
        <rect x="262" y="160" width="924" height="116" fill="#D8CBB0" />
        <rect x="0" y="300" width="1206" height="10" fill="#EFE6D4" />
        <rect x="0" y="326" width="1206" height="4" fill="#E7D9B3" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={90 + i * 36} y="92" width="26" height="152" fill="#454A4C" />
            <rect x={88 + i * 36} y="68" width="30" height="18" rx="2" fill={i % 2 === 0 ? '#E5DCC9' : '#FFC72C'} />
            <text x={103 + i * 36} y="81" textAnchor="middle" fontSize="8" fontWeight="800" fill="#181B22">{`0${i + 1}`}</text>
          </g>
        ))}
        <rect x="330" y="252" width="34" height="10" rx="2" fill="#FFC72C" />
        <rect x="560" y="252" width="34" height="10" rx="2" fill="#FFC72C" />
        <rect x="790" y="252" width="34" height="10" rx="2" fill="#FFC72C" />
        <g transform={`translate(${carX} 232)`}>
          <rect x="-46" y="-26" width="10" height="52" rx="3" fill="#D83A30" stroke="#181B22" strokeWidth="1.5" />
          <rect x="56" y="-30" width="8" height="60" rx="3" fill="#F5F0E5" stroke="#181B22" strokeWidth="1.5" />
          <rect x="-30" y="-36" width="22" height="12" rx="4" fill="#17191D" />
          <rect x="-30" y="24" width="22" height="12" rx="4" fill="#17191D" />
          <rect x="34" y="-34" width="20" height="11" rx="4" fill="#17191D" />
          <rect x="34" y="23" width="20" height="11" rx="4" fill="#17191D" />
          <path d="M-38 0 L-24 -14 L40 -14 L58 -8 L58 8 L40 14 L-24 14 Z" fill="#F8F3E8" stroke="#181B22" strokeWidth="2" />
          <rect x="-22" y="-4" width="46" height="8" rx="3" fill="#D83A30" />
          <ellipse cx="-6" cy="0" rx="13" ry="9" fill="#131821" stroke="#181B22" strokeWidth="1.5" />
          <ellipse cx="-6" cy="0" rx="5" ry="5" fill="#FFC72C" />
          <rect x="-34" y="-6" width="14" height="12" rx="2" fill="#FFF9EC" stroke="#181B22" strokeWidth="1" />
          <text x="-27" y="4" textAnchor="middle" fontSize="9" fontWeight="900" fill="#181B22">1</text>
        </g>
        <ellipse cx={carX} cy="232" rx="62" ry="42" fill="none" stroke="#FFC72C" strokeWidth="2" strokeDasharray="6 5" opacity="0.8" />
        <circle cx={carX} cy="184" r="5" fill="#FFC72C" />
        <text x={carX} y="168" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFF9EC" stroke="#171D2A" strokeWidth="4" paintOrder="stroke">
          {`#1  ${label}`}
        </text>
        <circle cx="362" cy="290" r="5" fill="#D83A30" />
        <circle cx="380" cy="290" r="5" fill="#D83A30" />
        <circle cx="398" cy="290" r="5" fill="#D83A30" />
        <rect x="1000" y="20" width="180" height="30" rx="4" fill="#171D2A" />
        <text x="1014" y="39" fontSize="9" fontWeight="800" fill="#FFF9EC">PIT LANE CAM / LIVE</text>
      </svg>
    </div>
  );
}
