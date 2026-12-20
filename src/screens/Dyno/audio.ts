import {channel,duck,hiss} from '@/audio/mix';
import type {EngineProfile} from '@/game/sim/engineProfile';

// One period covers two crankshaft revolutions. Each combustion event
// contributes to the Fourier series of the exhaust pressure pulses.
export function exhaust(cylinders:number,turbo:boolean){
 const levels=cylinders===4?[1,.81,1,.73]:cylinders===6?[1,.68,.85,1,.78,.7]:[1,.65,.98,.94,.59,1,.72,.63];
 const real=new Float32Array(81),imag=new Float32Array(81);
 for(let n=1;n<real.length;n++){
  const falloff=1/(1+(n/(cylinders*(turbo?1.9:3.3)))**1.6);
  levels.forEach((level,i)=>{
    const phase=2*Math.PI*n*(i+(level-1)*.075)/cylinders;
    real[n]+=Math.cos(phase)*level*falloff;
    imag[n]+=Math.sin(phase)*level*falloff;
  });
 }
 return {real,imag};
}
export function startMotor(profile:EngineProfile,race=false){
 const {ctx,out}=channel('motor');
 const {cylinders,aspiration,turboCount}=profile,turbo=aspiration==='turbo';
 const t=ctx.currentTime,master=ctx.createGain(),body=ctx.createBiquadFilter();
 const low=ctx.createBiquadFilter(),air=ctx.createBiquadFilter(),wind=ctx.createGain();
 const crank=ctx.createOscillator(),ex=ctx.createOscillator(),mechanical=ctx.createGain();
 const wave=exhaust(cylinders,turbo);
 ex.setPeriodicWave(ctx.createPeriodicWave(wave.real,wave.imag));
 ex.frequency.value=10;crank.frequency.value=40;
 crank.type=cylinders===4?'triangle':'sine';
 mechanical.gain.value=cylinders===4?.39:cylinders===6?.32:.27;
 body.type='peaking';body.frequency.value=cylinders===4?240:cylinders===6?380:510;body.gain.value=5;body.Q.value=1.35;
 low.type='lowpass';low.frequency.value=600;
 ex.connect(body).connect(low).connect(master);
 crank.connect(mechanical).connect(master);
 const noise=hiss(ctx);
 air.type='bandpass';air.Q.value=turbo?1.9:.65;air.frequency.value=1200;
 wind.gain.value=.015;noise.connect(air).connect(wind).connect(master);
 const spools=Array.from({length:turbo?turboCount:0},(_,i)=>{
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  gain.gain.value=0;osc.frequency.value=720+i*90;
  osc.connect(gain).connect(master);osc.start();return {osc,gain};
 });
 const tremolo=ctx.createOscillator(),depth=ctx.createGain();
 tremolo.frequency.value=19;depth.gain.value=5;tremolo.connect(depth).connect(ex.detune);
 master.gain.value=0;master.connect(out);
 const nodes=[noise,ex,crank,tremolo,...spools.map(s=>s.osc)];
 for(const n of [noise,ex,crank,tremolo])n.start(t);
 let stopped=false,pressure=0;
 duck(1);
 return {
  rev(rpm:number,boost:number){
   if(stopped)return;
   const now=ctx.currentTime,r=Math.min(1,rpm/profile.redlineRpm);
   pressure=turbo?Math.min(1,boost/2.5):0;
   ex.frequency.setTargetAtTime(rpm/120,now,.065);
   crank.frequency.setTargetAtTime(rpm/60*(cylinders===8?2:1),now,.065);
   low.frequency.setTargetAtTime(470+(turbo?2800:5600)*r,now,.08);
   air.frequency.setTargetAtTime(turbo?1100+pressure*2700:530+1600*r,now,.105);
   wind.gain.setTargetAtTime(turbo?.05+pressure*.37:.055+.15*r,now,.07);
   for(const [i,{osc,gain}] of spools.entries()){
    osc.frequency.setTargetAtTime(740+i*125+pressure*1950+r*560,now,.19);
    gain.gain.setTargetAtTime(pressure*.06/spools.length,now,.12);
   }
   master.gain.setTargetAtTime((race?.26:.55)*(.55+.45*r),now,.045);
  },
  stop(){
   if(stopped)return;
   stopped=true;duck(-1);
   const now=ctx.currentTime;
   ex.frequency.setTargetAtTime(9,now,.19);crank.frequency.setTargetAtTime(28,now,.18);
   if(turbo&&pressure>.08){
    wind.gain.setTargetAtTime(.82*pressure,now,.012);
    air.frequency.setTargetAtTime(650,now,.17);
    for(const {osc} of spools)osc.frequency.setTargetAtTime(550,now,.16);
   }
   master.gain.setTargetAtTime(0,now,race?.055:.145);
   for(const n of nodes)n.stop(now+.78);
   ex.onended=()=>master.disconnect();
  }
 };
}
