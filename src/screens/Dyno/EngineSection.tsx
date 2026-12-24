import {useEffect,useRef} from 'react';
import type {EngineProfile} from '@/game/sim/engineProfile';
import {benchMotion,crankPose} from './animateBench';

type Motion=ReturnType<typeof benchMotion>;
type Props={profile:EngineProfile;motion:Motion;focus?:string};

export function EngineSection({profile,motion,focus}:Props){
  const ref=useRef<HTMLCanvasElement>(null);
  const speed=useRef(motion);
  const phase=useRef({shaft:.85,fan:0});
  useEffect(()=>{speed.current=motion},[motion]);
  useEffect(()=>{
    const c=ref.current!.getContext('2d')!;
    let id=0, last=0;
    function frame(now:number){
      const dt=last?Math.min(now-last,60):0;
      last=now;
      const {shaft,fan}=phase.current;
      const {running,period,turbine}=speed.current;
      if(running) phase.current={shaft:shaft+dt*2*Math.PI/period,fan:fan+dt*2*Math.PI/turbine};
      draw(c,profile,shaft,fan,running,focus);
      if(running)id=requestAnimationFrame(frame);
    }
    frame(0);
    return ()=>cancelAnimationFrame(id);
  },[profile.layout,profile.turboCount,motion.running,focus]);
  return <canvas ref={ref} width={640} height={416} role="img" aria-label={'Corte frontal do motor '+profile.layout+' com pistões, válvulas e virabrequim'}/>;
}

function draw(c:CanvasRenderingContext2D,p:EngineProfile,angle:number,fan:number,running:boolean,focus?:string){
  const ink='#0b1220',gold='#ffc84a',light='#fff5d9';
  const alloy=['#616d7c','#e4e3d6','#fdf9e9','#a0abba','#505b6e'];
  const iron=['#344157','#65738a','#99a7b8','#536076','#202b3e'];
  const brass=['#854a29','#d09255','#ffe4a2','#bb713d','#653522'];
  const red=['#782c27','#d74631','#ff8060','#b73123','#652327'];
  const paint=(name:string,colors:string[])=>name===focus?brass:colors;
  c.setTransform(2,0,0,2,320,300);
  c.clearRect(-160,-150,320,208);
  c.lineJoin='round';
  function metal(x:number,y:number,w:number,h:number,colors=alloy){
    const g=c.createLinearGradient(x,y,x+w,y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    c.fillStyle=g;c.fillRect(x,y,w,h);c.lineWidth=1.6;c.strokeStyle=ink;c.strokeRect(x,y,w,h);
    c.fillStyle='#ffffff66';c.fillRect(x+1,y+1,w-2,1);
  }
  function disk(x:number,y:number,r:number,col:string){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill();
    c.lineWidth=1.5;c.strokeStyle=ink;c.stroke();
  }
  function tube(path:string,width:number,colors=alloy){
    const line=new Path2D(path);
    c.save();c.lineCap='round';
    [ink,colors[0],colors[3],colors[2]].forEach((color,i)=>{
      c.strokeStyle=color;c.lineWidth=[width+3,width,width*.7,width*.2][i];
      c.stroke(line);c.translate(0,-width*.09);
    });c.restore();
  }
  const tilt=p.layout==='L4'?0:p.layout==='V8'?Math.PI/4:Math.PI/5;
  const banks=tilt?[-tilt,tilt]:[0];
  // Fixed oil pan and side plumbing.
  metal(-46,12,92,14,iron);metal(-35,25,70,23,paint('oilPump',iron));
  for(let i=0;i<3;i++)metal(-29,28+i*6,58,4,iron);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const port=tilt?64:24;
    tube('M'+port+' -72 Q131 -77 131 -29 L131 12 Q131 30 99 30',11,paint('exhaust',brass));
    tube('M33 21 H93 Q113 21 113 -10 V-39 Q113 -55 92 -55 H25',7,iron);
    for(const x of [85,91])metal(x,14,4,14,alloy);
    metal(93,23,7,14,brass);
    metal(109,-54,8,10,iron);
    if(p.turboCount===2 || (p.turboCount===1 && side===1)){
      tube('M125 -20 Q114 -47 83 -40 H22',10,paint('turbo',alloy));
      c.translate(125,-17);
      disk(0,0,22,focus==='turbo'?gold:'#8694a6');disk(0,0,18,light);disk(0,0,15,ink);
      c.rotate(fan);c.fillStyle='#a8b7c7';
      for(let i=0;i<7;i++){
        c.rotate(2*Math.PI/7);c.fill(new Path2D('M0 0 Q-7 -9 1 -14 L5 -13 Q0 -9 3 0Z'));
      }
      disk(0,0,4,gold);
    }
    c.restore();
  }
  disk(0,0,41,'#657187');disk(0,0,35,ink);
  for(const a of banks){
    c.save();c.rotate(a);
    metal(-33,-118,66,83,paint('block',iron));
    c.fillStyle=ink;c.fillRect(-23,-116,46,96);
    for(const side of [-1,1]){
      metal(side*26-3,-114,6,79,paint('block',alloy));
      for(let j=0;j<8;j++)metal(side*33-4,-108+j*9,8,5,iron);
    }
    metal(-39,-135,78,19,paint('head',alloy));
    metal(-34,-144,68,10,paint('head',red));
    for(const x of [-29,29])disk(x,-125,4,'#566378');
    c.restore();
  }
  disk(0,0,29,focus==='crankshaft'?gold:'#485366');
  disk(0,0,24,'#202c40');
  c.save();c.rotate(angle);
  c.fillStyle='#78879c';c.fill(new Path2D('M-7 -21 H7 L20 14 Q0 34 -20 14Z'));
  disk(0,14,5,ink);c.restore();
  for(const [i,a] of banks.entries()){
    c.save();c.rotate(a);
    const pose=crankPose(angle-a+i*2*Math.PI);
    const {x,y,wrist}=pose;
    const h=wrist+102;
    if(running){
      const gas=c.createLinearGradient(0,-116,0,wrist-14);
      gas.addColorStop(0,pose.ignition?'#fff1a0':'#5acdef');
      gas.addColorStop(1,pose.ignition?'#ee4d20':'#235088');
      c.globalAlpha=pose.ignition*.94+pose.intake*.72;
      c.fillStyle=gas;c.fillRect(-22,-116,44,h);c.globalAlpha=1;
    }
    for(const side of [-1,1]){
      const lift=running?6*(side===1?pose.exhaust:pose.intake):0;
      metal(side*12-2,-129+lift,4,13,alloy);
      metal(side*12-7,-118+lift,14,3,side===1?brass:alloy);
      disk(side*12,-129,5,iron[0]);
    }
    tube('M0 '+wrist+' L'+x+' '+y,10,paint('pistons',alloy));
    metal(-21,wrist-14,42,25,paint('pistons',alloy));
    c.fillStyle=ink;
    for(const dy of [-11,-8,-5])c.fillRect(-21,wrist+dy,42,1.7);
    disk(0,wrist+3,5,iron[1]);disk(0,wrist+3,2,light);
    c.restore();
  }
  const pin=crankPose(angle);
  disk(pin.x,pin.y,9,light);disk(pin.x,pin.y,5,'#8691a3');
  disk(0,0,7,focus==='crankshaft'?gold:'#aeb6be');disk(0,0,3,ink);
}
