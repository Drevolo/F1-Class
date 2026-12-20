import {useEffect,useRef} from 'react';
import {livery} from '@/art/number';
import {createRng} from '@/game/sim/rng';
import {live,board,pitAt,pitExit,type Entry} from '@/game/sim/timing';

type Paint={id:string;num:number;color:string;name:string};
type Props={entries:Entry[];cars:Paint[];track:string;clock:number;moving:boolean;phase:string;focus:string;zoom:boolean};
// Original diagrammatic courses with an equal-length home straight for pit timing.
const routes:Record<string,string>={
 jacarepagua:'960,392 950,225 874,165 773,277 596,295 603,183 727,89 701,42 390,55 274,153 371,251 336,302 222,300 122,118 48,158 56,392',
 estoril:'945,392 942,87 757,45 590,55 550,202 756,249 671,317 405,217 385,60 139,49 58,132 153,225 42,339',
 imola:'951,392 948,217 830,225 746,67 566,52 595,242 474,270 378,93 163,44 48,189 193,230 48,344',
 monaco:'964,392 948,60 740,57 761,223 605,223 624,64 411,58 368,156 475,228 431,309 210,304 196,142 60,131 54,390',
 montreal:'974,392 903,223 731,242 649,69 529,101 412,52 130,114 42,202 201,230 291,308 73,350',
 silverstone:'941,392 950,212 791,75 554,54 502,226 744,296 376,303 294,66 56,118 59,261 185,299 62,367',
 hockenheim:'950,392 952,143 828,69 631,83 530,156 390,66 58,130 52,264 359,229 337,309 91,353',
 spielberg:'947,392 953,44 380,69 234,206 461,238 525,311 281,297 121,132 44,258 62,392',
 zandvoort:'944,392 940,147 740,51 605,185 757,246 660,315 405,264 530,75 299,63 240,182 95,108 48,258 168,296 37,370',
 monza:'952,392 950,265 705,128 635,55 375,51 295,176 73,79 44,249 259,303 54,377'
};
function surface(track:string){
 const route=routes[track]??routes.jacarepagua;
 const points=[[850,392],...route.split(' ').map(p=>p.split(',').map(Number)),[115,392]];
 let shape='M850 392';
 for(let i=1;i<points.length-1;i++){
  const [x,y]=points[i],a=points[i-1],b=points[i+1];
  shape+='L'+(x*.58+a[0]*.42)+' '+(y*.58+a[1]*.42)+'Q'+x+' '+y+' '+(x*.58+b[0]*.42)+' '+(y*.58+b[1]*.42);
 }
 shape+='L115 392';
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 path.setAttribute('d',shape);
 const length=path.getTotalLength();
 const samples=Array.from({length:1201},(_,i)=>path.getPointAtLength(i*length/1200));
 const weights=[0];
 for(let i=1;i<=1200;i++){
  const a=samples[Math.max(0,i-13)],b=samples[Math.min(1200,i+13)],c=samples[i];
  const bend=Math.hypot(a.x+b.x-2*c.x,a.y+b.y-2*c.y);
  weights.push(weights[i-1]+1+Math.min(1.35,bend/18));
 }
 let k=1;
 const lut=Array.from({length:3001},(_,i)=>{
  const u=i/3000;
  if(u>=.75)return {x:115+(u-.75)*2940,y:392};
  const w=u/.75*weights[1200];while(k<1200&&weights[k]<w)k++;
  const a=samples[k-1],b=samples[k],f=(w-weights[k-1])/(weights[k]-weights[k-1]);
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
 });
 // Measure gaps along the road, including the wrap across the finish line.
 const arc=[0];
 for(let i=1;i<lut.length;i++)arc.push(arc[i-1]+Math.hypot(lut[i].x-lut[i-1].x,lut[i].y-lut[i-1].y));
 const lap=arc[3000];
 function distance(u:number){
  const laps=Math.floor(u),t=(u-laps)*3000,i=Math.min(2999,Math.floor(t));
  return laps*lap+arc[i]+(t-i)*(arc[i+1]-arc[i]);
 }
 function at(s:number){
  const d=((s%lap)+lap)%lap;
  let lo=0,hi=3000;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(arc[mid]<=d)lo=mid;else hi=mid}
  const a=lut[lo],b=lut[hi],f=(d-arc[lo])/(arc[hi]-arc[lo]);
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
 }
 const bg=document.createElement('canvas');bg.width=2000;bg.height=1040;
 const c=bg.getContext('2d')!;c.scale(2,2);const r=createRng(track.length*811);
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 box(0,0,1000,520,'#69865c');
 for(let x=0;x<1000;x+=39)box(x,0,19,520,'#ffffff07');
 for(let i=0;i<8500;i++)box(r()*1000,r()*520,2,1,r()>.5?'#ffffff12':'#1d401828');
 for(let i=0;i<290;i++){
  const x=r()*1000,y=r()*365;
  box(x+3,y+4,11,11,'#28473377');box(x,y,12,10,'#32563c');box(x+2,y-2,8,8,'#426943');box(x+3,y,4,3,'#799456');
 }
 const road=new Path2D(shape+'L850 392Z');
 function stroke(w:number,color:string,dash:number[]=[]){
  c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.setLineDash(dash);c.stroke(road)
 }
 stroke(69,'#404e49');stroke(65,'#bbb9ac');stroke(62,'#81996d');stroke(51,'#f6eada');stroke(51,'#c74c39',[9,9]);stroke(42,'#44494d');stroke(40,'#e0dccb');stroke(38,'#54585a');stroke(24,'#505354');
 for(let j=0;j<2;j++)for(let x=85;x<=915;x+=8)box(x,382+19*j,6,1,'#ffffff30');
 const lane=new Path2D('M203 392 L251 451 H625 L674 392');
 c.lineWidth=23;c.strokeStyle='#eeecdf';c.stroke(lane);c.lineWidth=20;c.strokeStyle='#736e66';c.stroke(lane);
 for(let i=0;i<10;i++){
  const x=265+i*38.22;
  box(x-18,464,37,22,'#b3a88e');box(x-17,465,34,19,'#8a5146');
  box(x-4,473,9,1,'#ffdf60');box(x,469,1,9,'#ffdf60');
  box(x-17,487,36,26,'#383b42');box(x-16,488,33,19,'#aeb8bd');box(x-16,488,33,3,'#e2e5e2');
  for(let j=0;j<5;j++)box(x-13+6*j,494,2,11,'#909699');
 }
 for(let j=0;j<20;j++){
  const x=841-j*16,y=392+(j%2?9:-9);
  box(x-10,y-6,11,1,'#dedccf');box(x,y-6,1,12,'#dedccf');box(x-10,y+5,11,1,'#dedccf');
 }
 for(let i=0;i<12;i++)for(let j=0;j<2;j++)box(850+j*3,374+i*3,3,3,(i+j)%2?'#fcfae9':'#1d2434');
 for(let i=0;i<4;i++){
  const x=387+113*i;
  box(x+3,334,108,22,'#1f343566');box(x,331,108,23,'#383d43');box(x,330,108,4,'#e9e8da');
  for(let j=0;j<5;j++)for(let b=0;b<34;b++)box(x+3+b*3,335+j*3.5,2,2,['#d9553b','#f3ca5a','#eee8d5','#5775a3','#aaa59d'][Math.floor(r()*5)]);
 }
 for(const x of [137,716]){
  box(x,422,110,15,'#1d2738');c.fillStyle='#ffdf79';c.font='bold italic 10px monospace';c.fillText('F1 CLASS   //  85',x+5,433);
 }
 return {bg,at,distance};
}
export function Circuit(props:Props){
 const ref=useRef<HTMLCanvasElement>(null),latest=useRef(props);
 latest.current=props;
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d')!,{at,bg,distance}=surface(props.track);
  const sprites=new Map<string,HTMLCanvasElement>();
  for(const car of props.cars){
   const img=new Image(),sprite=document.createElement('canvas');sprite.width=140;sprite.height=76;
   img.onload=()=>{
    const c=sprite.getContext('2d')!;
    c.drawImage(img,0,0,140,76);
    const pixels=c.getImageData(0,0,140,76),v=pixels.data;
    for(let k=0;k<v.length;k+=4)if(v[k]>v[k+1]*1.65&&v[k]>v[k+2]*1.4){
     const shade=v[k]/220;
     for(let j=0;j<3;j++)v[k+j]=shade*parseInt(car.color.slice(j*2+1,j*2+3),16);
    }
    c.putImageData(pixels,0,0);sprites.set(car.id,sprite);
   };
   img.src=livery(car.num,car.id==='second');
  }
  let frame=0,shown=props.clock,phase=props.phase,wasMoving=false,prev='',lastCount=0;
  const positions=new Map<string,{s:number;target:number;lane:number;side:number}>();
  const ease=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  let tick=props.clock,from=tick,since=0;
  function draw(now:number){
   frame=requestAnimationFrame(draw);
   const {entries,cars,clock,focus,zoom,moving,phase:mode}=latest.current;
   const signature=focus+zoom+mode+clock;
   if(!moving&&!wasMoving&&signature===prev&&lastCount===sprites.size)return;
   prev=signature;lastCount=sprites.size;wasMoving=moving;
   // Interpolate between simulation ticks instead of braking at each update.
   const reset=phase!==mode||clock<shown||clock-tick>16;
   if(reset)positions.clear();
   if(reset||!moving){shown=from=tick=clock;since=now}
   else{
    if(tick!==clock){from=shown;tick=clock;since=now}
    shown=from+(tick-from)*Math.min(1,(now-since)/105);
   }
   phase=mode;
   const race=mode==='race',quali=mode==='qualifying';
   const standings=live(entries,race?shown:0),attempts=quali?board(entries,shown):[];
   const lanes=[Infinity,Infinity];
   // Hold visual order in a lane until there is room to pass alongside.
   const previous=new Map(positions);
   if(race&&previous.size)standings.sort((a,b)=>(previous.get(b.id)?.s??0)-(previous.get(a.id)?.s??0));
   // When a stop is due, open space in front of the entering car gradually.
   // Otherwise the compressed field would put it behind the pit entrance.
   const reserved=new Map<string,number>();
   const floor=[-Infinity,-Infinity];
   if(race)for(const t of [...standings].reverse()){
    if(t.complete||t.inPit)continue;
    const lane=previous.get(t.id)?.lane??t.index%2;
    if(t.now.pit&&t.progress<pitAt&&t.progress>pitAt-.25){
     const lead=distance(t.done+t.progress)-360*(1-ease((t.progress-pitAt+.25)/.25));
     floor[lane]=Math.max(floor[lane],lead);
     // A car crossing from the inside needs a gap in the outside file too.
     if(lane===0)floor[1]=Math.max(floor[1],lead+32);
    }
    reserved.set(t.id,floor[lane]);
    floor[lane]+=32;
   }
   const list=standings.map(t=>{
    const e=entries[t.index],d=attempts.find(q=>q.id===t.id);
    const p=d?d.progress:t.progress;
    const hide=t.out||!!(d&&(d.count===3||shown<e.start));
    const old=previous.get(t.id);
    let lane=old?.lane??t.index%2;
    const stall=e.stall??.86;
    const pit=race&&t.inPit;
    const approach=race&&t.now.pit>0&&!t.complete?ease((p-pitAt+.12)/.12)*(1-ease((p-pitExit)/.035)):0;
    // Preserve the staggered grid, accounting for the delay already in live().
    const start=14+16*t.index;
    const initial=distance(-(e.times[0].delay??0)/(e.times[0].lapTime-e.times[0].pit-(e.times[0].delay??0)));
    const grid=race?1-ease(shown/46):1;
    const target=d?distance(d.count+p):race?distance(t.done+p)-grid*(start+initial):-start;
    let s=target;
    if(race&&!hide&&!pit){
     if(old&&!Number.isFinite(reserved.get(t.id))&&target>lanes[lane]-17&&approach===0&&lanes[1-lane]>target+36&&
        !standings.some(other=>{
         const o=previous.get(other.id);
         return o&&o.lane!==lane&&Math.abs(old.s-o.s)<45;
        }))lane=1-lane;
     const gap=31+grid;
     s=Math.min(Math.max(target,reserved.get(t.id)??-Infinity),lanes[lane]-gap);
     // A timing-order change can alter the gap instantly. Bound catch-up
     // by distance travelled and never displace a moving car backwards.
     if(old){
      const step=Math.max(0,target-old.target);
      const advance=Math.min(s,old.s+step*1.8);
      s=Math.max(old.s,advance,Math.min(lanes[lane]-gap,old.s+step*.72));
     }
     lanes[lane]=s;
     if(lane===0&&approach>0&&p<pitAt)lanes[1]=Math.min(lanes[1],s+360*(1-approach));
    }
    const shift=old?Math.max(0,s-old.s)/45:1;
    const side=old?Math.max(old.side-shift,Math.min(lane,old.side+shift)):lane;
    positions.set(t.id,{s,target,lane,side});
    const a=at(s-10),b=at(s+10),pos=at(s);
    let angle=Math.atan2(b.y-a.y,b.x-a.x);
    const offset=(2*side-1)*(8+grid);
    if(pit){
     const ramp=Math.min(1,(p-pitAt)/.016,(pitExit-p)/.016);
     if(ramp<.58){
      lanes[1]=Math.min(lanes[1],s);
      if(lane===0&&ramp<.3)lanes[0]=Math.min(lanes[0],s);
     }
     const park=ease(1-Math.abs(p-stall)/.006);
     pos.y+=59*ramp+22*park+offset*(1-ramp);
     angle=(p<stall?1:-1)*.88*ease(ramp*5)*ease((1-ramp)*5);
     if(t.now.queue>0){
      const release=t.now.time-(1-stall)*(t.now.lapTime-t.now.pit)-(pitExit-stall)/(pitExit-pitAt)*(t.now.pit-t.now.queue)*.58;
      const service=(t.now.pit-t.now.queue)*.42;
      const wait=ease(1-Math.abs(p-stall)/.017)*(1-ease((shown-release+service)/1.2));
      pos.x-=24*wait;pos.y-=22*park*wait;
     }
    }else{pos.x-=Math.sin(angle)*offset;pos.y+=Math.cos(angle)*offset}
    const info=cars.find(c=>c.id===t.id)!;
    return {...pos,angle,id:t.id,info,parked:t.parked&&!t.waiting,hide};
   });
   const subject=list.find(t=>t.id===focus&&!t.hide)??list.find(t=>!t.hide);
   const close=zoom&&subject;
   const scale=close?3.1:1;
   ctx.resetTransform();ctx.imageSmoothingEnabled=false;ctx.scale(2,2);
   if(close){ctx.scale(scale,scale);ctx.translate(-Math.min(1000-1000/scale,Math.max(0,close.x-500/scale)),-Math.min(520-520/scale,Math.max(0,close.y-260/scale)))}
   ctx.drawImage(bg,0,0,1000,520);
   for(const car of list.reverse()){
    if(car.hide)continue;
    const {id,info,x,y,parked}=car;
    ctx.save();ctx.translate(x,y);ctx.rotate(car.angle+Math.PI);
    const sprite=sprites.get(id);
    ctx.fillStyle='#11151c77';ctx.fillRect(-13,-6,23,10);
    if(sprite)ctx.drawImage(sprite,-12,-6.5,24,13);
    if(parked)for(const dx of [-8,7])for(const dy of [-10,10]){
     ctx.fillStyle='#1f2430';ctx.fillRect(dx-3,dy-3,6,6);ctx.fillStyle=info.color;ctx.fillRect(dx-2,dy-2,4,4);
     ctx.fillStyle='#fff5dc';ctx.fillRect(dx-1,dy-1,2,2)
    }
    ctx.restore();
    if(id==='player'||id==='second'||(close&&id===focus)){
     const w=zoom?17:40,h=zoom?7:17;
     const dy=id==='second'&&y<466?20+h:0;
     ctx.save();ctx.translate(0,dy);
     ctx.fillStyle='#111824';ctx.fillRect(x-w/2-1,y-10-h-1,w+2,h+2);
     ctx.fillStyle=id===focus?'#ffcf40':'#fff6e1';ctx.fillRect(x-w/2,y-10-h,w,h);
     ctx.fillStyle='#131d2d';ctx.font='bold '+(zoom?5:12)+'px monospace';ctx.textAlign='center';ctx.fillText('#'+info.num,x,y-10-h*.25);ctx.restore();
    }
   }
  }
  frame=requestAnimationFrame(draw);return ()=>cancelAnimationFrame(frame);
 },[props.track,props.cars]);
 return <canvas ref={ref} width="2000" height="1040" aria-label="Circuito em pixel art com os carros e a via dos boxes"/>;
}
