declare module '*.svg?inline' {
  const url: string;
  export default url;
}

declare module '*.mp3?inline' {
 const url:string;
 export default url;
}
declare module '*.svg?raw' {const data:string;export default data;}
