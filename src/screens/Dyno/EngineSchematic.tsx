import type {EngineConfig} from '@/game/types';
import type {DEFAULT_ENGINE_SLOTS} from '@/game/state/engine';
import {useEffect,useRef} from 'react';
import type {EngineProfile} from '@/game/sim/engineProfile';


type Slot=typeof DEFAULT_ENGINE_SLOTS[number];
// Top view drawn at native sprite resolution. Ports follow cylinder count.
export function EngineSchematic({profile:p,preview,selected,onSelect}:{profile:EngineProfile;preview:EngineConfig;selected?:Slot;onSelect?:(key:Slot)=>void}){
 const ref=useRef<HTMLCanvasElement>(null);
 const parts=preview.parts;
 const id=(k:string)=>parts[k]?.specId??'';
 const turbo=p.turboCount;
 const zones:Record<Slot,number[][]>={
   block:[[80,13,80,103]],head:[[80,18,25,92],...(p.layout==='L4'?[]:[[135,18,25,92]])],
   pistons:[[92,29,12,70]],crankshaft:[[108,103,24,12]],intake:[[p.layout==='L4'?128:108,21,24,80]],
   turbo:turbo===2?[[40,63,32,32],[168,63,32,32]]:[[168,63,32,32]],
   exhaust:[[155,100,24,42]],ecu:[[102,117,36,15]],radiator:[[10,20,20,80],[210,20,20,80]],
   oilPump:[[80,107,21,12]],gearbox:[[101,133,38,12]],
 };
 useEffect(()=>{
 const c=ref.current!.getContext('2d')!;
 c.clearRect(0,0,240,146);
 const dark='#0e131e',alloy=['#333942','#656b73','#a3adb6','#dee2e0','#81888f'],steel=['#282d37','#42495a','#687486','#96a4b5','#4d5568'];
 const copper=id('exhaust')==='exhaust-race'?['#532e23','#a14b21','#e98c42','#ffdb8e','#b75b21']:alloy;
 function rect(x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function plate(x:number,y:number,w:number,h:number,col=steel){
  rect(x-1,y+1,w+2,h,dark);rect(x+1,y-1,w-2,h+4,dark);rect(x,y,w,h,col[0]);
  rect(x+1,y+1,w-2,h-3,col[1]);rect(x+2,y+1,w-5,h-4,col[2]);rect(x+2,y+1,w-5,1,col[3]);rect(x+1,y+2,1,h-5,col[3]);rect(x+w-4,y+2,2,h-4,col[4]);
 }
 function disk(x:number,y:number,r:number,color:string){
  for(let i=-r;i<=r;i++){const n=Math.round(Math.sqrt(r*r-i*i));rect(x-n,y+i,n*2+1,1,color)}
 }
 function bolt(x:number,y:number){rect(x-1,y-1,3,3,dark);rect(x-1,y-1,2,2,'#b8bfca');rect(x-1,y-1,1,1,'white')}
 function pipe(d:string,w:number,col=alloy){
  c.lineJoin='round';c.lineCap='round';
  [dark,col[0],col[1],col[2],col[3]].forEach((color,i)=>{
   c.save();c.strokeStyle=color;c.lineWidth=[w+2,w,w*.79,w*.56,w*.19][i];c.translate(0,i<3?0:i===3?-w*.09:-w*.23);c.stroke(new Path2D(d));c.restore()
  })
 }
 const inline=p.layout==='L4',count=inline?4:p.cylinders/2;
 const rad=id('radiator').includes('race')?23:id('radiator').includes('light')?12:17;
 const cap=id('head').includes('race')?['#511914','#75271f','#bb4430','#ffa078','#842e26']:id('head').includes('end')?alloy:steel;
 plate(97,109,46,21);plate(83,24,74,94,alloy);plate(87,13,66,104);
 plate(104,10,32,105,alloy);
 for(const sign of [-1,1]){
  c.save();c.translate(120,0);c.scale(sign,1);
  pipe('M 5 19 Q 47 -4 98 19 L 98 31',5);
  pipe('M 9 109 Q 70 131 98 107 L 98 94',5);
  plate(99-rad/2|0,20,rad,79,alloy);
  for(let y=25;y<94;y+=2)rect(101-(rad>>1),y,rad-5,1,y<43?'#275950':'#293e5a');
  for(let j=0;j<rad-5;j+=4)rect(101-(rad>>1)+j,25,1,69,'#e2f3ff80');
  rect(99-(rad>>1),43,rad,3,'#3e414b');bolt(99,21);bolt(99,97);
  if(!inline||sign===1||turbo===2){
   const x=inline?sign===1?-9:24:30;
   for(let i=0;i<count;i++){
    const y=count===3?34+i*29:29+i*23;
    pipe('M '+x+' '+y+' Q '+(54+i*6)+' '+y+' 64 79',7,copper);
   }
   pipe('M 64 79 Q 69 103 47 122 L 40 139',9,copper);
   disk(40,138,5,copper[2]);disk(40,138,3,dark);
   if(turbo===2||turbo===1&&sign===1){
    pipe('M 64 79 L 64 29 Q 63 14 17 23',10,steel);
    const r=turbo===2?13:16;
    for(const [j,col] of [dark,alloy[1],alloy[3],alloy[2],alloy[0],dark].entries())disk(64,79,r-[0,1,3,4,6,7][j],col);
    for(let m=0;m<9;m++){
     c.save();c.translate(64,79);c.rotate(m*Math.PI*2/9);rect(1,-1,r-8,2,'#a7b5bd');c.restore()
    }
    disk(64,79,3,copper[2]);bolt(64,79);
   }
  }
  c.restore();
 }
 if(turbo===1&&!inline)pipe('M56 79 Q 92 137 164 110 Q184 103 184 95',6,copper);
 for(const x of inline?[90]:[80,135]){
  plate(x,17,inline?35:25,94,cap);
  for(let i=0;i<count;i++){
   const y=count===3?34+i*29:29+i*23;
   for(let k=-2;k<=2;k++)rect(x+4,y+k*3,inline?26:16,1,k===0?cap[3]:cap[1]);
   const port=x+(inline?18:x===80?18:6);
   disk(port,y,5,dark);disk(port,y,4,'#92302c');disk(port-1,y-1,2,'#ff7652');bolt(port,y);
   if(!turbo||inline){
    const a=inline?140:x===80?112:127;
    disk(a,y,8,dark);disk(a,y,7,alloy[3]);disk(a,y,6,alloy[1]);disk(a,y,5,dark);rect(a-4,y,9,1,p.induction==='carbs'?'#dfac54':'#636776');
   }
  }
  for(const y of [20,64,107]){bolt(x+2,y);bolt(x+(inline?31:21),y)}
 }
 if(turbo&&!inline){
  plate(110,19,20,85,alloy);rect(115,22,5,76,'#e9e9e5');disk(120,28,7,steel[0]);disk(120,28,5,alloy[2]);bolt(120,28);
 }
 plate(103,117,34,14);rect(107,121,25,6,dark);
 for(let i=0;i<7;i++)rect(108+3*i,123,2,3,id('ecu')==='ecu-race'?'#63ddba':'#d4a868');
 c.save();c.translate(inline?96:87,63);c.rotate(-Math.PI/2);c.fillStyle='#fff4d7';c.letterSpacing='0px';c.font='bold 7px monospace';c.fillText(p.layout,-5,0);c.restore();
 plate(104,134,32,9);for(let x=108;x<134;x+=5)rect(x,135,2,7,alloy[2]);
 if(selected && !(selected==='turbo'&&!turbo)){
   for(const [x,y,w,h] of zones[selected]){
     c.fillStyle='#ffce4826';c.fillRect(x,y,w,h);
     c.strokeStyle='#ffce48';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);
   }
 }
 },[parts,p,selected]);
 return <canvas ref={ref} width={240} height={146} aria-hidden="true" onClick={onSelect?event=>{
   const box=event.currentTarget.getBoundingClientRect();
   const x=(event.clientX-box.left)*240/box.width,y=(event.clientY-box.top)*146/box.height;
   const slots=Object.keys(zones) as Slot[];
   const hit=slots.reverse().find(k=>(k!=='turbo'||turbo>0)&&zones[k].some(([l,t,w,h])=>x>=l&&x<=l+w&&y>=t&&y<=t+h));
   if(hit)onSelect(hit);
 }:undefined}/>;
}
