import {useEffect, useRef} from 'react';
import asphalt from '@/art/track.svg?inline';

interface ViewProps { moving:boolean; speed:number; lap:number }
export function TrackView({moving,speed,lap}: ViewProps) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const offset=useRef(0);
  const multiplier=useRef(speed);multiplier.current=speed;
  const road=useRef<HTMLImageElement>();
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if(!ctx)return;
    const surface=ctx;
    surface.imageSmoothingEnabled=false;
    const image=road.current ??=new Image();
    const animate=moving && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last=0,frame=0;
    function draw(time:number) {
      if(animate && last)offset.current=(offset.current+Math.min(60,time-last)*0.55*Math.sqrt(multiplier.current))%1392;
      last=time;
      const x=Math.floor(offset.current);
      surface.drawImage(image,x,0);
      surface.drawImage(image,x-1392,0);
      if(!lap){
        for(const edge of [380,910]){
          surface.fillStyle='#EEE8D4';
          surface.fillRect(edge,81,6,211);
          for(const y of [81,286])surface.fillRect(edge+(edge===380?0:-45),y,50,6);
        }
      }
      if(animate) frame=requestAnimationFrame(draw);
    }
    if(!image.src)image.src=asphalt;
    if(image.complete && image.naturalWidth)draw(0);
    else image.onload=()=>draw(0);
    return ()=>{image.onload=null;cancelAnimationFrame(frame);};
  },[moving,lap]);
  return <canvas ref={canvas} width="1392" height="366" aria-label="Vista superior da pista"/>;
}
