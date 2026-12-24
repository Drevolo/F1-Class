import {pitWindow,type Crossing} from '@/game/sim/timing';

export function serviceProgress(lap:Crossing,stall:number|undefined,time:number){
  const {arrive,release}=pitWindow(lap,stall);
  const start=arrive+lap.queue;
  return time<start||time>=release ? null : (time-start)/(release-start);
}

// Replay the actual service interval, including pauses and changes of race speed.
export function pitCamera(c:CanvasRenderingContext2D,sprite:HTMLCanvasElement,
  color:string,num:number,tyre:string,progress:number){
  const ink='#131a27',cream='#fff1cf',gold='#ffca50';
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{
    c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const ease=(t:number)=>{
    const a=Math.max(0,Math.min(1,t));
    return a*a*(3-2*a);
  };
  function tyreSprite(x:number,y:number,stripe:string){
    rect(x-16,y-9,32,18,ink);rect(x-14,y-11,28,22,ink);
    rect(x-12,y-10,17,19,'#272e39');rect(x-10,y-10,4,19,'#444754');
    rect(x-13,y+6,26,3,stripe);
  }
  function mechanic(x:number,y:number){
    rect(x-10,y-8,22,20,'#15172070');
    rect(x-10,y-10,20,19,ink);rect(x-9,y-8,18,15,color);
    for(const side of [-1,1]){
      rect(x+side*8-2,y-14,5,13,ink);rect(x+side*8-1,y-10,3,9,cream);
      rect(x+side*5-2,y+6,5,6,ink);
    }
    rect(x-6,y-8,12,13,ink);rect(x-5,y-6,10,10,cream);
    rect(x-5,y-5,10,4,ink);rect(x-3,y-5,5,1,'#82c5de');
  }
  c.save();c.setTransform(4,0,0,4,1000,520);
  rect(-250,-130,500,260,'#0c1421ad');
  rect(-211,-119,422,238,ink);rect(-208,-116,416,232,'#51545c');
  rect(-186,-84,372,168,cream);rect(-184,-82,368,164,'#873e41');
  rect(-173,-71,346,142,'#793a40');
  for(const x of [-60,61])for(const y of [-40,40]){
    rect(x-44,y-11,88,22,'#63363d');rect(x-2,y-25,4,50,gold);
  }
  rect(-208,-116,416,26,ink);rect(-208,90,416,26,ink);
  c.textAlign='center';c.font='bold 14px monospace';c.fillStyle=cream;
  c.fillText('BOX  /  #'+num+'    •    '+tyre.toUpperCase(),0,-98);
  c.fillStyle=gold;
  c.fillText(progress<.17?'LEVANTANDO':progress<.48?'RETIRANDO PNEUS':progress<.83?'MONTANDO PNEUS':'LIBERANDO',0,107);
  const reach=ease(progress*6)-ease((progress-.82)*6);
  rect(-103,-50,212,110,'#15172555');
  c.drawImage(sprite,-104,-56,208,112);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    for(const x of [-59,61]){
      const off=ease((progress-.17)*3.4),fit=ease((progress-.48)*3.4);
      // Hide the painted tyre on the base sprite while the hub is exposed.
      rect(x-18,23,36,31,'#63363d');rect(x-4,22,8,17,ink);
      rect(x-6,33,12,10,'#979fa9');rect(x-3,36,6,5,ink);
      tyreSprite(x-35*off,37+25*off,'#9799a2');
      tyreSprite(x+35*(1-fit),37+25*(1-fit),tyre==='macio'?'#ff5040':tyre==='duro'?cream:gold);
      mechanic(x,76-16*reach);
      mechanic(x-35,72+5*off);
      mechanic(x+35,77-5*fit);
    }
    c.restore();
    c.save();c.scale(side,1);c.rotate(-Math.PI/2);
    rect(-3,96,6,44,gold);rect(-10,99,20,5,ink);
    mechanic(0,159-22*reach);c.restore();
  }
  c.restore();
}
