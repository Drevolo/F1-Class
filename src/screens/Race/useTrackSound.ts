import {useEffect,useRef} from 'react';
import {startMotor} from '../Dyno/audio';
import type {EngineConfig} from '@/game/types';
import {getInstalledSpecs} from '@/game/state/engine';
import {getEngineProfile} from '@/game/sim/engineProfile';

export function useTrackSound(active:boolean,engine:EngineConfig,rpm:number,boost:number,pit:boolean){
 const current=useRef({rpm,boost,pit});
 current.current={rpm,boost,pit};
 useEffect(()=>{
  if(!active)return;
  const profile=getEngineProfile(engine,getInstalledSpecs(engine));
  let motor:ReturnType<typeof startMotor>;
  try{motor=startMotor(profile,true)}catch{return}
  const beginning=performance.now();
  const update=()=>{
   const seconds=(performance.now()-beginning)/1000;
   const {rpm,boost,pit}=current.current;
   const u=seconds%6;
   const load=u<4.5?.66+.34*((u/1.5)%1):1-(u-4.5)*.24;
   motor.rev(pit?2650:Math.min(profile.redlineRpm,rpm*load*1.15),pit?0:boost*load);
  };
  update();const tick=setInterval(update,65);
  return ()=>{clearInterval(tick);motor.stop()};
 },[active,engine]);
}
