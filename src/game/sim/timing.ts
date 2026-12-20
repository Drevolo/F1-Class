import {createRng} from './rng';
export const ms=(n:number)=>Math.round(n*1000)/1000;
export type Crossing={delay?:number;time:number;lapTime:number;pit:number;queue:number;stops:number;tyre:string};
export type Entry={stall?:number;id:string;start:number;attempts:number[][];times:Crossing[];failed:boolean};
export const total=(a:number[])=>ms(a.reduce((x,y)=>x+y,0));
export function qualify(bases:{id:string;base:number}[],seed:number){
 const rng=createRng(seed^0x432afe);
 const entries:Entry[]=bases.map(({id,base},j)=>({
  id,start:j*3,times:[],failed:false,
  attempts:Array.from({length:3},(_,i)=>{
    const error=rng()<.15?rng()*1.85:0;
    const sector=Math.floor(rng()*3);
    return [.312,.362,.326].map((fraction,k)=>ms(fraction*(base+.32-i*.16)+(rng()-.5)*.6+(k===sector?error:0)));
  })
 }));
 const duration=Math.ceil(Math.max(...entries.map(e=>e.start+e.attempts.reduce((n,a)=>n+total(a),0))));
 return {entries,duration};
}
export function board(entries:Entry[],clock:number){
 return entries.map(e=>{
  let elapsed=clock-e.start,best=Infinity,count=0,progress=0;
  let split:number[]=[];
  if(elapsed>=0)for(const attempt of e.attempts){
   const lap=total(attempt);
   if(elapsed<lap){
    split=attempt.filter((_,i)=>total(attempt.slice(0,i+1))<=elapsed);
    progress=elapsed/lap;
    break;
   }
   best=Math.min(best,lap);elapsed-=lap;count++;split=attempt;
  }
  return {id:e.id,best,count,split,progress,elapsed:count===3?0:Math.max(0,elapsed)};
 }).sort((a,b)=>a.best-b.best);
}
export const pitAt=.78;
export const pitExit=.94;
export function passage(v:Crossing,progress:number,stall=.86){
 const travel=v.lapTime-v.pit-(v.delay??0);
 const lane=Math.min(1,Math.max(0,(progress-pitAt)/(pitExit-pitAt)));
 const moving=(v.pit-v.queue)*.58;
 return v.time-v.lapTime+(v.delay??0)+travel*progress+moving*lane+(progress>stall?v.pit-moving:0);
}
export function pitWindow(v:Crossing,stall=.86){
 const arrive=passage(v,stall);
 return {start:passage(v,pitAt),arrive,release:arrive+(v.pit-v.queue)*.42+v.queue,end:passage(v,pitExit)};
}
export function live(entries:Entry[],clock:number){
 return entries.map((e,index)=>{
  const n=e.times.findIndex(l=>l.time>clock);
  const complete=n<0;
  const done=complete?e.times.length:n;
  const prev=e.times[done-1],now=e.times[done]??prev;
  const delay=now.delay??0,running=now.lapTime-now.pit-delay;
  const elapsed=clock-(prev?.time??0),stall=e.stall??.86;
  const {start,arrive,release,end}=pitWindow(now,stall);
  const inPit=!complete&&now.pit>0&&clock>=start&&clock<end;
  const parked=inPit&&clock>=arrive&&clock<release;
  const progress=complete?0:inPit?clock<arrive?pitAt+(stall-pitAt)*(clock-start)/(arrive-start)
    :parked?stall:stall+(pitExit-stall)*(clock-release)/(end-release)
    :(elapsed-delay-(clock>=end?now.pit:0))/running;
  const waiting=parked&&clock<arrive+now.queue;
  const distance=done+progress-(waiting?.0001:0);
  return {id:e.id,index,done,complete,out:complete&&e.failed,prev,now,elapsed,inPit,progress,distance,
   parked,waiting,remaining:inPit?end-clock:0,
   changed:!complete&&now.pit>0&&clock>=release,stops:(prev?.stops??0)+Number(!complete&&now.pit>0&&clock>=release),tyre:now.pit&&clock<release&&!complete?prev?.tyre:now.tyre};
 }).sort((a,b)=>Number(a.out)-Number(b.out)||b.distance-a.distance||
  (a.complete&&b.complete?a.prev.time-b.prev.time:0)||a.index-b.index);
}

// Calculate rank just before pit entry and again when the car rejoins.
export function pitReport(entries:Entry[]){
 const changes=entries.flatMap(e=>e.times.flatMap((v,i)=>{
   if(!v.pit)return [];
   const {start,end}=pitWindow(v,e.stall);
   const rank=(time:number)=>live(entries,time).findIndex(d=>d.id===e.id)+1;
   return [{id:e.id,lap:i+1,start,end,lane:ms(end-start),service:ms((v.pit-v.queue)*.42),pit:v.pit,queue:v.queue,tyre:v.tyre,before:rank(start-.001),after:rank(end+.001)}];
 }));
 return changes.sort((a,b)=>b.end-a.end);
}
