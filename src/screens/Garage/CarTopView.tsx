export function CarTopView({ number }: { number: string }) {
  return (
    <svg className="car-top-view" viewBox="0 0 400 130" role="img" aria-label="Vista superior do carro">
      <rect x="34" y="44" width="16" height="42" rx="3" fill="#D83A30" stroke="#181B22" strokeWidth="1.5" />
      <rect x="344" y="38" width="16" height="54" rx="3" fill="#FFF9EC" stroke="#181B22" strokeWidth="1.5" />
      <rect x="74" y="18" width="34" height="14" rx="5" fill="#15171D" stroke="#07090D" strokeWidth="1.5" />
      <rect x="74" y="98" width="34" height="14" rx="5" fill="#15171D" stroke="#07090D" strokeWidth="1.5" />
      <rect x="296" y="22" width="30" height="12" rx="5" fill="#15171D" stroke="#07090D" strokeWidth="1.5" />
      <rect x="296" y="96" width="30" height="12" rx="5" fill="#15171D" stroke="#07090D" strokeWidth="1.5" />
      <path d="M58 60 L88 52 L286 52 L340 44 L348 50 L348 80 L340 86 L286 78 L88 78 L58 70 Z" fill="#FFF9EC" stroke="#181B22" strokeWidth="2" />
      <rect x="150" y="59" width="150" height="12" rx="6" fill="#D83A30" />
      <ellipse cx="206" cy="65" rx="19" ry="13" fill="#1C2436" stroke="#111622" strokeWidth="2" />
      <ellipse cx="206" cy="65" rx="8" ry="7" fill="#FFC72C" stroke="#181B22" strokeWidth="1.5" />
      <rect x="112" y="42" width="62" height="16" rx="7" fill="#D83A30" stroke="#181B22" strokeWidth="1.5" />
      <rect x="112" y="72" width="62" height="16" rx="7" fill="#D83A30" stroke="#181B22" strokeWidth="1.5" />
      <rect x="96" y="58" width="34" height="14" rx="4" fill="#FFF9EC" stroke="#181B22" strokeWidth="1.5" />
      <text x="113" y="69" textAnchor="middle" fontSize="11" fontWeight="900" fill="#181B22" fontFamily="Barlow Condensed, sans-serif">{number}</text>
      <text x="258" y="72" fontSize="9" fontWeight="800" fill="#181B22" fontFamily="Barlow Condensed, sans-serif">HALCYON</text>
    </svg>
  );
}
