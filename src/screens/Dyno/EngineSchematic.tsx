import type { EngineProfile } from '@/game/sim/engineProfile';

interface Props {
  profile: EngineProfile;
  boostTarget: number;
  afr: number;
  advanceDeg: number;
  redlineRpm: number;
  peakPowerCv: number;
}

export function EngineSchematic({ profile, boostTarget, afr, advanceDeg, redlineRpm, peakPowerCv }: Props) {
  const turbo = profile.aspiration === 'turbo';
  const boost = Math.min(boostTarget, profile.boostCap);
  const banks = profile.layout === 'V8' ? 4 : profile.cylinders >= 6 ? 3 : 2;

  return (
    <svg className="engine-schematic" viewBox="0 0 360 150" role="img" aria-label="Esquema do motor">
      <Radiator x={12} side="left" />
      <Radiator x={296} side="right" />

      <rect x="96" y="34" width="168" height="82" rx="12" fill="#626A75" stroke="#090D15" strokeWidth="2" />
      <rect x="104" y="24" width="152" height="28" rx="8" fill="#A7AEB0" stroke="#171B22" strokeWidth="1.5" />
      <rect x="104" y="98" width="152" height="28" rx="8" fill="#A7AEB0" stroke="#171B22" strokeWidth="1.5" />
      <rect x="136" y="42" width="88" height="66" rx="6" fill="#E0D9C9" stroke="#111622" strokeWidth="1.5" />
      <rect x="158" y="50" width="44" height="50" rx="5" fill="#424956" stroke="#080D16" strokeWidth="1" />

      {Array.from({ length: banks }).map((_, i) => {
        const x = 116 + i * (128 / Math.max(1, banks - 1));
        return (
          <g key={`p${i}`}>
            <circle cx={x} cy="38" r="9" fill="#414853" stroke="#DDD3C1" strokeWidth="1.5" />
            <circle cx={x} cy="112" r="9" fill="#414853" stroke="#DDD3C1" strokeWidth="1.5" />
          </g>
        );
      })}

      <path d="M150 30 C150 14 210 14 210 30" fill="none" stroke="#CE7442" strokeWidth="4" strokeLinecap="round" />
      <path d="M150 120 C150 136 210 136 210 120" fill="none" stroke="#CE7442" strokeWidth="4" strokeLinecap="round" />
      <path d="M104 44 C82 44 78 64 96 70" fill="none" stroke="#CE7442" strokeWidth="3" />
      <path d="M256 44 C278 44 282 64 264 70" fill="none" stroke="#CE7442" strokeWidth="3" />

      {turbo ? (
        <g>
          <circle cx="286" cy="72" r="19" fill="#BE7543" stroke="#111622" strokeWidth="2" />
          <circle cx="286" cy="72" r="10" fill="none" stroke="#F0C080" strokeWidth="2" />
          <circle cx="286" cy="72" r="4" fill="#FFC72C" opacity={0.35 + (boost / Math.max(1, profile.boostCap)) * 0.65} />
          <text x="286" y="102" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFC72C">T{profile.turboCount}</text>
          {profile.turboCount > 1 ? (
            <>
              <circle cx="286" cy="34" r="14" fill="#BE7543" stroke="#111622" strokeWidth="2" />
              <circle cx="286" cy="34" r="6" fill="none" stroke="#F0C080" strokeWidth="2" />
            </>
          ) : null}
        </g>
      ) : (
        <g>
          <rect x="268" y="60" width="30" height="24" rx="5" fill="#424956" stroke="#171B22" strokeWidth="1.5" />
          <text x="283" y="76" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FFF9EC">NA</text>
        </g>
      )}

      <text x="180" y="82" textAnchor="middle" fontSize="24" fontWeight="900" fill="#FFF9EC" fontFamily="Barlow Condensed, sans-serif">
        {profile.layout}
      </text>
      <text x="14" y="142" fontSize="7" fontWeight="700" fill="#B7BEC9">{redlineRpm} RPM</text>
      <text x="76" y="142" fontSize="7" fontWeight="700" fill="#FFC72C">{peakPowerCv.toFixed(0)} CV</text>
      <text x="128" y="142" fontSize="7" fontWeight="700" fill="#B7BEC9">AFR {afr.toFixed(1)}</text>
      <text x="186" y="142" fontSize="7" fontWeight="700" fill="#B7BEC9">AV {advanceDeg.toFixed(0)}°</text>
      <text x="236" y="142" fontSize="7" fontWeight="700" fill={turbo ? '#FFC72C' : '#B7BEC9'}>
        {turbo ? `BOOST ${boost.toFixed(1)}` : 'ASPIRADO'}
      </text>
    </svg>
  );
}

function Radiator({ x, side }: { x: number; side: 'left' | 'right' }) {
  const slats = [0, 1, 2, 3, 4, 5, 6];
  return (
    <g>
      <rect x={x} y="28" width="52" height="94" rx="5" fill="#657585" stroke="#111622" strokeWidth="2" />
      {slats.map((i) => (
        <rect key={`${side}${i}`} x={x + 6} y={38 + i * 11} width="40" height="5" rx="1.5" fill={i < 4 ? '#5DB278' : '#5C9CB4'} />
      ))}
    </g>
  );
}
