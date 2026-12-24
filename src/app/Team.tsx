import {useAppStore} from '@/game/state/store';
import {raceDay,activeProjects,capacity} from '@/game/data/development';
export function usePaint(){
 const color=useAppStore(s=>s.save.identity.color);
 const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 const angle=Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b)*180/Math.PI;
 return {filter:'hue-rotate('+(angle-7)+'deg) saturate('+Math.max(.2,(Math.max(r,g,b)-Math.min(r,g,b))/170)+')'};
}
export function Team(){
 const {day,season,identity,research,session}=useAppStore(s=>s.save);

 const page=useAppStore(s=>s.screen);
 const advance=useAppStore(s=>s.advanceDays);
 const left=raceDay(season.round)-day;
 const over=season.round>season.calendar.length;
 return <>
 <div className="daybar"><i style={{background:identity.color}}/><b>{identity.name}</b><span>{identity.story}</span>
 <strong>Dia {day} • {over?'Fim da temporada':left?left+(left===1?' dia':' dias')+' até o GP':'Dia de corrida'}</strong>
 <span> P&D • {activeProjects(research).length}/{capacity(research)} bancadas</span>
 {!over&&!session&&(left?<><button className="chip" onClick={()=>advance(1)}>+1 dia</button><button className="chip" onClick={()=>advance(left)}>Avançar até o GP</button></>:page!=='race'?<button className="chip" onClick={()=>useAppStore.getState().setScreen('race')}>Ir para a classificação</button>:null)}
 </div>
 </>
}
