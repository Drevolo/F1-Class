// Stylised gauge and animation timing. Never affects the simulation.
export function benchMotion(rpm:number,limit:number,boost:number,paused:boolean){
  const load=Math.max(0,Math.min(1,rpm/Math.max(1,limit)));
  return {
    running:load>0&&!paused,
    lights:Math.ceil(load*12),
    shake:Math.round(420-260*load),
    belt:Math.round(1500-1100*load),
    turbine:Math.round(1100/(1+load+Math.max(0,boost))),
  };
}
