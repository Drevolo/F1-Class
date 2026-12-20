import track from './Reta_de_Neon.mp3?inline';
import {create} from 'zustand';
const defaults={music:32,motor:72,fx:58};
export type Bus=keyof typeof defaults;
const key='f1class.volumes';
const initial={...defaults};
try{
 const data=JSON.parse(localStorage.getItem(key)||'{}');
 for(const b of Object.keys(initial) as Bus[])if(Number.isFinite(data[b]))initial[b]=Math.max(0,Math.min(data[b],100));
}catch{}
export const useLevels=create<typeof defaults>(()=>initial);
let context:AudioContext|undefined;
let music:HTMLAudioElement;
let buses:Record<Bus,GainNode>;
let engines=0;
function refresh(){
 if(!context)return;
 const levels=useLevels.getState();
 for(const b of Object.keys(levels) as Bus[]){
  const volume=levels[b]/100*(b==='music'?(engines && levels.motor ? .14 : .54):1);
  buses[b].gain.setTargetAtTime(volume,context.currentTime,b==='music'?.08:.015);
 }
}
export function volume(bus:Bus,n:number){
 useLevels.setState({[bus]:n});refresh();
 try{localStorage.setItem(key,JSON.stringify(useLevels.getState()))}catch{}
}
export function duck(change:number){engines=Math.max(0,engines+change);refresh()}
export function channel(b:Bus){
 if(!context)throw Error('Áudio indisponível');
 return {ctx:context,out:buses[b]};
}
function unlock(){
 if(!window.AudioContext)return;
 try{
 if(!context){
  const c=new AudioContext();
  const limiter=c.createDynamicsCompressor();
  limiter.threshold.value=-10;limiter.ratio.value=5;limiter.knee.value=8;limiter.connect(c.destination);
  buses={music:c.createGain(),motor:c.createGain(),fx:c.createGain()};
  for(const bus of Object.values(buses)){bus.gain.value=0;bus.connect(limiter)}
  context=c;refresh();
  music=new Audio(track);music.loop=true;
  c.createMediaElementSource(music).connect(buses.music);
 }
 if(context.state!=='running')void context.resume().catch(()=>{});
 if(music.paused&&!document.hidden)void music.play().catch(()=>{});
 }catch{/* Play remains available when sound is unsupported. */}
}
export function initAudio(){
 for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,unlock,true);
 document.addEventListener('visibilitychange',()=>{
  if(!context)return;
  if(document.hidden){music.pause();void context.suspend().catch(()=>{})}else unlock();
 });
}
export function hiss(c:AudioContext){
 const src=c.createBufferSource(),buf=c.createBuffer(1,c.sampleRate,c.sampleRate);
 const data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 src.buffer=buf;src.loop=true;return src;
}
const scores={
 select:[510],buy:[740,988,1480],install:[300,450],hire:[392,494,587,784],
 sponsor:[440,554,659,880],research:[330,494,659],done:[587,740,880,1175],
 day:[360,540],start:[392,784],pit:[310,440,310],finish:[523,659,784,1047,1319],service:[220,440,660],save:[440,660]
};
export function cue(id:keyof typeof scores){
 if(!context||!useLevels.getState().fx)return;
 const c=context,t=c.currentTime,short=id==='select'||id==='day';
 const mechanical=['install','buy','service','pit'].includes(id);
 if(mechanical){
  const n=hiss(c),f=c.createBiquadFilter(),g=c.createGain();
  f.type='bandpass';f.frequency.value=id==='pit'?1300:2900;f.Q.value=2;
  n.connect(f).connect(g).connect(buses.fx);n.start(t);
  for(const d of id==='pit'?[0,.14,.28]:[0,.056]){
    g.gain.setValueAtTime(.38,t+d);g.gain.exponentialRampToValueAtTime(.0001,t+d+.052)
  }
  n.stop(t+.36);
 }
 scores[id].forEach((hz,i)=>{
  const o=c.createOscillator(),g=c.createGain(),at=t+i*(short?.045:id==='finish'?.115:.076);
  o.type=mechanical?'triangle':'sine';o.frequency.value=hz;
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(short?.065:.14,at+.005);
  g.gain.exponentialRampToValueAtTime(.0001,at+(short?.07:.34));
  o.connect(g).connect(buses.fx);o.start(at);o.stop(at+.36);
 });
}
