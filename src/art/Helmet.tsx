const colors=['#e34832','#1762b4','#17836d','#e48f13','#8f52bc','#3574a1'];
export function Helmet({driver}:{driver:string}){
  const seed=Array.from(driver).reduce((sum,c,i)=>sum+c.charCodeAt(0)*(i+1),0);
  return <svg className="driver-helmet" viewBox="0 0 52 42" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#111a2a" d="M4 16h3v-5h4V7h5V4h8V2h12v2h6v4h5v6h3v15h-3v6h-6v3H27v2H2V29h3v-5H3v-8Z"/>
    <path fill={colors[seed%colors.length]} d="M7 18h3v-6h4V9h5V6h7V5h9v2h6v3h4v6h2v12h-3v5h-5v2H26v2H5v-7h3Z"/>
    <path fill="#fff2ce" d="M11 14h6v-4h6V8h12v2H24v2h-5v3h-8ZM6 32h12l16-9h13v4H35l-16 8H6Z"/>
    <path fill="#10192a" d="M5 16h28v7h-5v3h-9v2H6Z"/>
    <path fill="#4b7097" d="M7 18h20v3h-6v2H7Z"/>
    <path fill="#bfd9ed" d="M9 18h12l-4 3H9Z"/>
    <path fill="#151d2d" d="M8 29h8v2H8zm22-12h5v6h-5z"/>
    <path fill="#d9d6c5" d="M31 18h3v3h-3z"/>
  </svg>;
}
