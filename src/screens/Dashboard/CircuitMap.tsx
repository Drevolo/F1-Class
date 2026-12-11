interface CircuitMapProps {
  label: string;
  className?: string;
}

const MONZA_PATH =
  'M88 38 C120 20 150 20 175 34 L205 34 C220 34 225 44 232 52 L260 52 ' +
  'C280 52 285 38 305 38 L352 38 C370 38 380 48 384 62 L396 100 ' +
  'C402 118 396 130 384 142 L350 168 C338 178 322 178 308 168 L276 146 ' +
  'C264 138 250 138 238 146 L208 166 C196 176 180 176 168 166 L136 142 ' +
  'C124 132 122 118 128 106 L148 70 C154 58 148 46 136 42 L110 34 ' +
  'C102 32 94 34 88 38 Z';

export function CircuitMap({ label, className }: CircuitMapProps) {
  return (
    <div className={`circuit-frame${className ? ` ${className}` : ''}`}>
      <svg className="circuit-svg" viewBox="0 0 440 200" role="img" aria-label={`Circuito de ${label}`}>
        <path d={MONZA_PATH} fill="none" stroke="#D83A30" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
        <path d={MONZA_PATH} fill="none" stroke="#F9F3E5" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <ellipse cx="88" cy="38" rx="6" ry="6" fill="#FFC72C" stroke="#181B22" strokeWidth="1.5" />
      </svg>
      <span className="circuit-label">{label}</span>
    </div>
  );
}
