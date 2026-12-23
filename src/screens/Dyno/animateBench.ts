import type {EngineProfile} from '@/game/sim/engineProfile';

type Telemetry={current:{rpm:number;boost:number}};
const turn=2*Math.PI;

// One complete four-stroke cycle takes two crank revolutions.
export function pistonPose(angle:number){
  const radius=6,rod=16;
  const x=radius*Math.cos(angle),y=radius*Math.sin(angle);
  return {x,y,pin:x+Math.sqrt(rod*rod-y*y)};
}

export function animateBench(c:CanvasRenderingContext2D,p:EngineProfile,telemetry:Telemetry,paused:boolean){
  const base=document.createElement('canvas');
  base.width=c.canvas.width;
  base.height=c.canvas.height;
  base.getContext('2d')!.drawImage(c.canvas,0,0);
  const inline=p.layout==='L4';
  const rows=inline?4:p.cylinders/2;
  const phases=inline?[0,3,1,2]:rows===3?[0,4,2,3,1,5]:[0,5,3,6,4,1,7,2];
  let frame=0,last=0,angle=0,rotor=0;

  function box(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function disc(x:number,y:number,r:number,color:string){
    c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=color;c.fill();
  }
  function cylinder(phase:number){
    const {x,y,pin}=pistonPose(phase);
    const cycle=(phase/turn)%2;
    // Local x runs from the crankshaft out to the cylinder head.
    box(-7,-10,39,20,'#080e19');
    box(8,-9,23,18,'#91a3ae');
    box(8,-7,22,14,'#18253a');
    const firing=cycle<.46;
    const gas=firing?'#ee7134':cycle<1?'#7d4435':cycle<1.5?'#3688ac':'#226185';
    box(pin+4,-7,26-pin,14,gas);
    if(firing){
      box(pin+4,-4,26-pin,8,'#ffbc54');
      box(28,-2,2,4,'#fff1ae');
    }
    disc(0,0,7,'#515c74');
    disc(0,0,2,'#b9c9cc');
    c.beginPath();c.moveTo(x,y);c.lineTo(pin,0);
    c.lineWidth=4;c.strokeStyle='#a1b3c5';c.stroke();
    disc(x,y,3,'#d5e3e5');disc(x,y,1.5,'#344050');
    box(pin-3,-7,7,14,'#8295aa');
    box(pin+2,-7,2,14,'#eef1da');
    box(pin,-7,1,14,'#47556a');
    disc(pin-1,0,2,'#233148');
    box(30,-6,2,4,cycle>=1&&cycle<1.5?'#81e3fc':'#546176');
    box(30,2,2,4,cycle>=.5&&cycle<1?'#fa965e':'#546176');
  }
  function draw(now:number){
    const dt=last?Math.min(.05,(now-last)/1000):0;
    last=now;
    const {rpm,boost}=telemetry.current;
    const load=Math.min(1,rpm/p.redlineRpm);
    // Display at 1/60 speed so the firing sequence remains legible.
    angle=(angle+dt*turn*rpm/3600)%(turn*2);
    rotor=(rotor+dt*turn*(.55+load+boost*.32))%turn;
    c.clearRect(0,0,base.width,base.height);
    c.save();
    c.translate(Math.round(Math.sin(angle*2)*load*.9),Math.round(Math.cos(angle)*load*.8));
    c.drawImage(base,0,0);
    for(let bank=0;bank<(inline?1:2);bank++){
      const sign=inline||bank===1?1:-1;
      c.save();c.translate(inline?96:120,0);c.scale(sign,1);
      box(inline?-8:5,17,inline?41:34,94,'#465365');
      const shaft=inline?0:7;
      box(shaft-3,19,6,90,'#aabac5');
      for(let i=0;i<rows;i++){
        c.save();c.translate(shaft,rows===3?34+i*29:29+i*23);
        cylinder(angle+phases[bank*rows+i]*turn*2/p.cylinders);
        c.restore();
      }
      c.restore();
    }
    for(const sign of inline&&p.turboCount!==2?[1]:[-1,1]){
      c.save();c.translate(120,0);c.scale(sign,1);
      if(p.turboCount===2||(p.turboCount===1&&sign===1)){
        c.save();c.translate(64,79);
        const radius=p.turboCount===2?6:9;
        disc(0,0,radius,'#172132');
        c.rotate(rotor);
        for(let i=0;i<7;i++){
          c.rotate(turn/7);box(1,-1,radius-1,2,i===0?'#ffb442':'#a6c1d1');
        }
        disc(0,0,2,'#dee8eb');c.restore();
      }
      const pulse=(Math.sin(angle*rows*0.5+sign*Math.PI/2)+1)/2;
      disc(40,138,3,'#bc4c26');
      box(38,137,4,3+load*(2+3*pulse),'#ff963b');
      box(39,137,2,2+3*load*pulse,'#ffe682');
      c.restore();
    }
    c.restore();
    if(!paused)frame=window.setTimeout(()=>draw(performance.now()),1000/30);
  }
  draw(performance.now());
  return ()=>window.clearTimeout(frame);
}
