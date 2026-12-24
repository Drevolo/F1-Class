// Side view for the team dashboard. All body panels use the career livery.
function Tyre({x,y,r}:{x:number;y:number;r:number}){
  return <g transform={`translate(${x} ${y}) scale(${r/20})`}>
    <circle r="20" fill="#090f1b"/>
    <circle r="18" fill="#232839"/>
    <path d="M-16-5A17 17 0 0 1 16-5" stroke="#454953" fill="none" strokeWidth="3"/>
    <circle r="14" fill="#101523" stroke="#f2bd50"/>
    <circle r="10" fill="#868692"/><circle r="8" fill="#2c3440"/>
    {[0,60,120,180,240,300].map(a=><path key={a} transform={'rotate('+a+')'} d="M-1 0V-9H1V0Z" fill="#b7b6af"/>)}
    <circle r="4" fill="#111928"/><circle r="2" fill="#f9bc50"/>
  </g>;
}

export function TeamCar({color,number,name}:{color:string;number:number;name:string}){
  return <svg viewBox="0 0 260 80" className="team-profile" role="img" aria-label={name+' • Carro '+number} shapeRendering="crispEdges">
    <ellipse cx="130" cy="72" rx="125" ry="5" fill="#0a1022" opacity=".64"/>
    <g stroke="#101729" strokeWidth="2" strokeLinejoin="round">
      <path d="M5 66H16V61H58L80 64H188L228 56H249V64H218L182 69H70L37 67H5Z" fill="#232839"/>
      <path d="M193 48H230V27H235V53H196Z" fill="#9a9da1"/>
      <path d="M215 9H252V39H229L217 29Z" fill={color}/>
      <path d="M215 9H253V16H215Z" fill="#fff8df"/>
      <path d="M100 39L109 27H130L144 13H155L169 25H183L199 44L175 58H91Z" fill="#232a39"/>
      <path d="M110 34V27L115 22H124L130 28V36Z" fill="#ffc52b"/>
      <path d="M108 28H122V32H109Z" fill="#435773"/>
      <path d="M9 58L74 44L102 33H113L119 39H131L144 19H164L194 32L209 50L181 64H73L60 55L10 64Z" fill="#fff6db"/>
      <path d="M85 43H181L191 51L177 64H85L77 55Z" fill={color}/>
      <path d="M4 56H31L40 68H4Z" fill={color}/>
    </g>
    <path d="M11 58L78 44L100 36H109L100 42L73 49L11 62ZM139 30L145 20H164L193 33L199 40H174L164 30Z" fill={color}/>
    <path d="M87 45H176L182 48H84Z" fill="#fff" opacity=".42"/>
    <path d="M83 59H181L176 63H86Z" fill="#131d36" opacity=".42"/>
    <path d="M85 47H105L100 59H84L81 54Z" fill="#1e2530"/>
    {[0,1,2,3,4].map(i=><path key={i} d={'M'+(88+3*i)+' 48l-2 10'} stroke="#60606c"/>)}
    <path d="M116 51H153V56H116ZM7 60H27V62H7ZM225 20H249V23H225Z" fill="#fff8e7"/>
    <path d="M133 49H141L136 58H128Z" fill={color}/>
    <circle cx="167" cy="53" r="9" fill="#fff9ea"/>
    <text x="167" y="57" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="12" fill="#111928">{number}</text>
    <Tyre x={54} y={55} r={17}/><Tyre x={205} y={51} r={21}/>
  </svg>;
}
