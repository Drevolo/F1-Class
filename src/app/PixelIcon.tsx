const shapes={
 dashboard:'M1 1h6v6H1z M9 1h6v4H9z M9 7h6v8H9z M1 9h6v6H1z',
 workshop:'M10 1h3v1h-2v2h-1v2h2V5h2V3h1v4h-1v1h-1v1H9v1H8v1H7v1H6v1H5v2H1v-4h2v-1h1V9h1V8h1V7h1V3h1V2h2z',
 dyno:'M1 6h2V4h2V2h6v2H5v2H3v5h2v2H1z M13 6h2v7h-4v-2h2z M6 9h2V8h1V7h1V6h1V5h1V4h2v2h-1v1h-1v1h-1v1h-1v1H9v2H6z',
 garage:'M1 5h2V4h2V3h2V2h2v1h2v1h2v1h2v9h-2V7H3v7H1z M5 9h6v2H5z M5 12h6v2H5z',
 rnd:'M5 1h6v2h-1v4h1v2h2v2h1v4H2v-4h1V9h2V7h1V3H5z M7 3v5H6v2h4V8H9V3z',
 calendar:'M1 3h3V1h2v2h4V1h2v2h3v12H1z M3 6v7h10V6z M5 8h2v3H5z M9 8h2v3H9z',
 race:'M1 1h2v14H1z M3 2h12v9H3z M3 2v3h3V2z M9 2v3h3V2z M6 5v3h3V5z M12 5v3h3V5z M3 8v3h3V8z M9 8v3h3V8z',
 standings:'M1 2h14v5h-2v2h-3v1H9v3h3v2H4v-2h3v-3H6V9H3V7H1z M3 4v3h2V4z M11 4v3h2V4z',
 finance:'M1 9h3v5H1z M6 6h3v8H6z M11 2h3v12h-3z'
};
export function PixelIcon({name}:{name:string}){
 return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges"><path fill="currentColor" fillRule="evenodd" d={shapes[name as keyof typeof shapes]}/></svg>
}
