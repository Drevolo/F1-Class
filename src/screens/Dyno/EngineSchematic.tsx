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
  const cylinders = profile.cylinders;
  const layout = profile.layout;
  const boost = Math.min(boostTarget, profile.boostCap);
  const heat = Math.min(1, (advanceDeg - 20) / 20 * 0.5 + (afr > (turbo ? 12.8 : 13.5) ? 0.3 : 0) + (turbo ? boost / Math.max(1, profile.boostCap) * 0.4 : 0.1));
  const hot = heatColor(heat);
  const boreY = layout === 'V8' ? 34 : 38;
  const boreH = layout === 'V8' ? 26 : 24;
  const boreW = 18;
  const gap = 4;
  const totalW = cylinders * boreW + (cylinders - 1) * gap;
  const startX = 80 - totalW / 2;
  const pipes = turbo ? profile.turboCount : 0;

  return (
    <svg className="engine-schematic" viewBox="0 0 160 120" role="img" aria-label="Esquema do motor">
      <rect x="0" y="0" width="160" height="120" fill="#12110f" />
      {/* block */}
      <rect x="18" y="28" width="124" height="58" rx="2" fill="#2a2622" stroke="#6b5a3a" strokeWidth="1.5" />
      <rect x="22" y="32" width="116" height="10" fill="#1f1c18" stroke="#4a4236" strokeWidth="0.8" />
      <text x="80" y="40" textAnchor="middle" fontSize="6" fill="#c9a86a" fontFamily="Consolas, monospace">{profile.label}</text>

      {/* cylinders */}
      {Array.from({ length: cylinders }).map((_, i) => {
        const x = startX + i * (boreW + gap);
        const fill = i % 2 === 0 ? '#3a2f24' : '#332a21';
        return (
          <g key={i}>
            <rect x={x} y={boreY} width={boreW} height={boreH} rx="1" fill={fill} stroke="#8a734a" strokeWidth="0.8" />
            <rect x={x + 4} y={boreY + 4} width={boreW - 8} height={boreH - 10} rx="1" fill={hot} opacity="0.35" />
            <line x1={x + boreW / 2} y1={boreY + boreH - 6} x2={x + boreW / 2} y2={boreY + boreH + 10} stroke="#a89e8c" strokeWidth="1" />
            <circle cx={x + boreW / 2} cy={boreY + boreH + 12} r="2.2" fill="none" stroke="#a89e8c" strokeWidth="0.8" />
          </g>
        );
      })}

      {/* crank */}
      <rect x="24" y="78" width="112" height="5" rx="1" fill="#5a5246" stroke="#8a734a" strokeWidth="0.7" />
      <text x="80" y="97" textAnchor="middle" fontSize="5" fill="#a89e8c" fontFamily="Consolas, monospace">VIRABREQUIM / {layout}</text>

      {/* intake plenum */}
      <rect x="34" y="16" width="52" height="10" rx="1" fill="#2f3a2f" stroke="#6a9a5a" strokeWidth="0.8" />
      <text x="60" y="23" textAnchor="middle" fontSize="4.5" fill="#b9d7a8" fontFamily="Consolas, monospace">{profile.induction === 'carbs' ? 'CARBURADORES' : 'INJEÇÃO'}</text>
      {Array.from({ length: Math.min(cylinders, 6) }).map((_, i) => {
        const x = startX + i * (boreW + gap) + boreW / 2;
        return <line key={i} x1={x} y1={26} x2={x} y2={34} stroke="#6a9a5a" strokeWidth="0.8" />;
      })}

      {/* turbo / exhaust */}
      {turbo ? (
        <g>
          {Array.from({ length: pipes }).map((_, i) => {
            const tx = pipes === 1 ? 118 : (i === 0 ? 110 : 132);
            const ty = 48;
            return (
              <g key={i}>
                <circle cx={tx} cy={ty} r="9" fill="#3a2a22" stroke="#c97a5a" strokeWidth="1" />
                <circle cx={tx} cy={ty} r="5" fill="none" stroke="#d4a040" strokeWidth="0.8" />
                <circle cx={tx} cy={ty} r="2" fill="#d4a040" opacity={0.4 + boost / Math.max(1, profile.boostCap) * 0.6} />
                <line x1={tx - 9} y1={ty} x2={100} y2={ty - 4 + i * 8} stroke="#c97a5a" strokeWidth="1" />
                <text x={tx} y={ty + 16} textAnchor="middle" fontSize="4" fill="#d4a040" fontFamily="Consolas, monospace">T{i + 1}</text>
              </g>
            );
          })}
          <text x="122" y="74" textAnchor="middle" fontSize="4.5" fill="#f0c080" fontFamily="Consolas, monospace">BOOST {boost.toFixed(1)}bar</text>
        </g>
      ) : (
        <g>
          <rect x="122" y="44" width="28" height="10" rx="1" fill="#2a2520" stroke="#8a734a" strokeWidth="0.8" />
          <text x="136" y="51" textAnchor="middle" fontSize="4.2" fill="#a89e8c" fontFamily="Consolas, monospace">NA / ESC</text>
          <line x1={100} y1={50} x2={122} y2={50} stroke="#8a734a" strokeWidth="1" />
        </g>
      )}

      {/* gauges */}
      <text x="8" y="112" fontSize="4.8" fill="#a89e8c" fontFamily="Consolas, monospace">RPM {redlineRpm}</text>
      <text x="58" y="112" fontSize="4.8" fill="#c9a86a" fontFamily="Consolas, monospace">{peakPowerCv.toFixed(0)}cv</text>
      <text x="92" y="112" fontSize="4.8" fill={heat > 0.6 ? '#f0b0a4' : '#b9d7a8'} fontFamily="Consolas, monospace">AFR {afr.toFixed(1)}</text>
      <text x="128" y="112" fontSize="4.8" fill="#a89e8c" fontFamily="Consolas, monospace">AV {advanceDeg.toFixed(0)}°</text>
    </svg>
  );
}

function heatColor(t: number): string {
  if (t > 0.75) return '#d05030';
  if (t > 0.45) return '#d4a040';
  return '#6a9a5a';
}
