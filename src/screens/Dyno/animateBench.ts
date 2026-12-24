// Stylised gauge and animation timing. Never affects the simulation.
export function benchMotion(rpm:number,limit:number,boost:number,paused:boolean){
  const load=Math.max(0,Math.min(1,rpm/Math.max(1,limit)));
  return {
    running:load>0&&!paused,
    lights:Math.ceil(load*12),

    period:Math.round(1450-1080*load),
    turbine:Math.round(1100/(1+load+Math.max(0,boost))),
  };
}

// One visible cylinder per bank. Angles are measured from top dead centre.
export function crankPose(angle:number) {
  const x=20*Math.sin(angle), y=-20*Math.cos(angle);
  const wrist=y-Math.sqrt(74**2-x**2);
  const cycle=((angle/(2*Math.PI))%2+2)%2;
  return {
    x,y,wrist,
    ignition:cycle<.38 ? Math.sin(Math.PI*cycle/.38) : 0,
    exhaust:cycle>.5 && cycle<1 ? Math.sin(2*Math.PI*(cycle-.5)) : 0,
    intake:cycle>1 && cycle<1.5 ? Math.sin(2*Math.PI*(cycle-1)) : 0,
  };
}
