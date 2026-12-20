// Reta de Neon • 112 BPM, D minor, 40 bars
import {writeFileSync} from 'node:fs';
const sr=44100, q=60/112/4, N=Math.round(sr*q*16*40), L=new Float32Array(N),R=new Float32Array(N);
let seed=538;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
const sin=Math.sin, tau=Math.PI*2;
function note(s,key,len,amp,voice,pan=0){
 const hz=440*2**((key-69)/12),off=Math.round(s*q*sr),dur=len*q;
 let prev=0,sm=0;
 for(let i=0;i<dur*sr;i++){
  const t=i/sr,phase=tau*hz*t,k=(off+i)%N;
  let v=0;
  if(voice=='kick')v=sin(tau*(49*t+2.3*(1-Math.exp(-54*t))))*Math.exp(-10*t)+noise()*.13*Math.exp(-190*t);
  if(voice=='snare'||voice=='hat'){
   const n=noise();sm+=.38*(n-sm);
   v=voice=='hat'?(n-prev)*.55*Math.exp(-5*t/dur):(.78*(sm-prev*.4)+.4*sin(t*1170))*Math.exp(-19*t);
   prev=n;
  }
  if(voice=='bass')v=Math.tanh(1.4*sin(phase)+.55*sin(phase*2)+.3*sin(phase*3))*Math.exp(-3*t);
  if(voice=='pad')v=(sin(phase)+.57*sin(phase*1.003)+.35*sin(phase*2.002)+.16*sin(3*phase))*Math.min(1,t*6,(dur-t)*4)*(.83-.17*Math.cos(tau*t/(4*q)));
  if(voice=='pluck')v=sin(phase+1.4*sin(phase*2)*Math.exp(-22*t))*Math.exp(-8*t);
  if(voice=='lead'){
   const x=phase+.09*sin(t*33)*Math.min(t*5,1);
   v=(sin(x)+.36*sin(x*2)+.25*sin(3*x)+.15*sin(5*x)+.3*sin(phase*.996))*Math.exp(-1.55*t);
  }
  v*=amp*Math.min(1,t*(voice==='kick'?3400:500),(dur-t)*55);
  L[k]+=v*(1-pan);R[k]+=v*(1+pan);
 }
}
const harmony=[[38,57,60,65,69],[34,53,57,62,65],[29,53,57,60,67],[36,55,60,62,64],[31,53,58,62,69],[33,55,57,61,64]];
const hook=[
 [[0,69,2],[3,72,1],[4,74,4],[10,77,2],[13,76,2]],
 [[0,74,5],[7,69,2],[10,65,2],[12,69,3]],
 [[0,72,3],[4,69,2],[7,67,4],[12,65,2],[14,67,1]],
 [[0,64,4],[6,67,2],[10,72,3],[14,76,2]],
 [[0,77,5],[6,76,1],[8,74,3],[12,72,2],[14,69,2]],
 [[0,70,3],[4,74,3],[8,69,3],[13,65,2]],
 [[0,67,2],[3,70,3],[7,74,2],[10,77,4]],
 [[0,76,4],[5,73,2],[8,69,5]]
];
for(let b=0;b<40;b++){
 const s=b*16,j=b%8,c=harmony[[0,1,2,3,0,1,4,5][j]],lift=b>=24&&b<32,breakdown=b>=16&&b<20;
 c.slice(1).forEach((n,i)=>note(s,n,16.4,.033,'pad',i%2?.48:-.48));
 for(let i=0;i<8;i++)note(s+2*i,c[1+[0,2,1,3,2,1,3,2][i]]+(lift?12:0),1.86,.063,'pluck',i%2?.55:-.55);
 for(const i of breakdown?[0,8]:[0,3,6,8,10,13,15])note(s+i,c[0]+([6,13].includes(i)?12:0),i===15?1:1.95,.186,'bass');
 if(!breakdown){
  for(const i of (lift?[0,4,8,12]:[0,6,8,11]))note(s+i,0,2.6,.42,'kick');
  for(const i of (j===7?[4,12,14,15]:[4,12]))note(s+i,0,1.65,.32,'snare');
  for(let i=0;i<16;i+=lift?1:2)note(s+i,0,i%4===2?.95:.52,i%4===2?.104:.056,'hat',.28);
 }
 if((b>=4&&b<16)||(b>=20&&b<36))for(const [i,k,l] of hook[j]){
  note(s+i,k,l,.124,'lead',-.09);note(s+i+3,k,l,.033,'lead',.54);note(s+i+6,k,l,.015,'lead',-.6);
  if(lift)note(s+i,k-12,l,.058,'lead',.15)
 }
}
const pcm=new Int16Array(N*2);
for(let i=0;i<N;i++){pcm[i*2]=Math.tanh(1.42*L[i])*31000;pcm[i*2+1]=Math.tanh(1.42*R[i])*31000}
writeFileSync(process.stdout.fd,Buffer.from(pcm.buffer));
