import {useEffect,useMemo,useState} from 'react';
import {lineup,styles} from '@/game/state/drivers';
import {useAppStore} from '@/game/state/store';
import {getTrackById} from '@/game/data/tracks';
import {canCoverDebt} from '@/game/sim/economy';
import {raceDay} from '@/game/data/development';
import {simulateTeam,plan,ids} from '@/game/sim/teamRace';
import {board,live,ms,passage,pitAt,pitReport} from '@/game/sim/timing';
import type {Strategy,Tyre,Pace} from '@/game/sim/race';
import {formatLap,money} from '@/app/presentation';
import {RIVAL_DRIVERS,withPlayer,constructorStandings} from '@/app/championship';
import {ScreenFrame} from '@/ui/ScreenFrame';
import {Tag} from '@/ui/Tag';
import {Circuit} from './Circuit';
import {cue} from '@/audio/mix';
import {useTrackSound} from './useTrackSound';
import './weekend.css';

const compounds:Tyre[]=['macio','médio','duro'];
const rhythms:Pace[]=['poupar','normal','atacar'];

export function RaceScreen(){
 const save=useAppStore(s=>s.save);
 const {identity,season,team}=save;
 const {setScreen,nextSeason}=useAppStore.getState();
 const entry=season.calendar[season.round-1];
 if(!entry||team.cash<0){
  const first=season.standings.find(s=>s.teamId==='player');
  const ranking=constructorStandings(withPlayer(first?.points??0,first?.wins??0,season.standings,identity));
  return <div className="finish"><h1>{canCoverDebt(save)?'Saldo negativo':team.cash<0?'Falência da equipe':'Temporada encerrada • '+season.year}</h1>
    <p>Construtores • P{ranking.findIndex(t=>t.team===identity.name)+1} • Saldo {money(team.cash)}</p>
    <button className="btn btn-cream" onClick={()=>setScreen('standings')}>Classificação</button>
    {team.cash>=0?<button className="btn btn-primary" onClick={nextSeason}>Iniciar temporada {season.year+1}</button>:canCoverDebt(save)?<button className="btn btn-primary" onClick={()=>setScreen('workshop')}>Vender reservas para cobrir {money(-team.cash)}</button>:<p>Abra Histórias para iniciar outra carreira.</p>}</div>
 }
 if(!lineup(save))return <div className="finish"><h1>Complete a dupla para largar</h1><p>Cada carro precisa de um piloto contratado.</p><button className="btn btn-primary" onClick={()=>setScreen('garage')}>Contratar na garagem</button></div>;
 const track=getTrackById(entry.trackId)!;
 return <ScreenFrame eyebrow={`TEMPORADA ${season.year} / RODADA ${season.round}`}
   title={'GP de '+track.name} tags={<Tag tone="navy">{track.country} • {track.laps} voltas</Tag>}
   footerLeft={`F1 CLASS • TEMPORADA ${season.year} • CORRIDA`} footerRight={identity.name}>
   <Weekend key={season.round}/>
 </ScreenFrame>;
}

function Weekend(){
 const save=useAppStore(s=>s.save);
 const {identity,season,team,day,session}=save;
 const {setScreen,setSession,recordRaceResult,advanceDays}=useAppStore.getState();
 const [running,play]=useState(false);
 const [showTimes,timesView]=useState(false);
 const [focus,watch]=useState(0);
 const [speed,rate]=useState(1);
 const [lights,setLights]=useState(0);
 const [zoom,setZoom]=useState(false);
 const [rival,pick]=useState('');
 const [motors,showMotors]=useState(false);
 const track=getTrackById(season.calendar[season.round-1].trackId)!;
 const left=raceDay(season.round)-day;
 const a=session?.strategy,b=session?.second;
 const opts=useMemo(()=>[a??plan(),b??plan('duro')],[a,b]);
 const result=useMemo(()=>simulateTeam(save,opts[0],opts[1]),
  [opts,season,save.engine,save.secondEngine,save.research,save.seed,save.roster,identity]);
 const {cars,entries,finish,qualifying,starting}=result;
 const report=useMemo(()=>pitReport(entries),[entries]);
 const phase=session?.phase??(session?'race':'ready');
 const racing=phase==='race',grid=phase==='grid',qual=phase==='qualifying';
 const clock=session?.clock??(session?.lap?Math.max(...entries.map(e=>e.times[session.lap-1]?.time??0)):0);
 const end=racing&&clock>=finish;
 const q=board(qualifying.entries,grid?qualifying.duration:qual?clock:0);
 const timing=live(entries,racing?clock:0);
 const own=ids.map(id=>timing.find(e=>e.id===id)!);
 const leader=timing[0];
 const following=own[focus].out?1-focus:focus;
 const selectedId=rival||ids[following];
 const observed=timing.find(t=>t.id===selectedId)??own[following];
 const selectedIndex=result.configs.findIndex(c=>c.id===observed.id);
 const config=result.configs[selectedIndex];
 const inBox=racing&&timing.some(t=>t.inPit);
 const moving=running&&!end&&!grid&&(!lights||lights===6);
 useEffect(()=>{
   if(!lights||!running)return;
   const timer=setTimeout(()=>{
     if(lights===5)cue('start');
     setLights(lights===6?0:lights+1);
   },lights===5?700:400);
   return ()=>clearTimeout(timer);
 },[lights,running]);
 const max=qual?qualifying.duration:finish;
 const interval=100;
 const scale=qual?9:inBox?5:zoom?4:14;
 const upcoming=report.filter(e=>e.start>clock).at(-1);
 const increment=Math.min(interval/1000*speed*scale,racing&&upcoming?upcoming.start-clock+.025:Infinity);
 const number=(id:string)=>identity.numbers[ids.indexOf(id)]??Array.from({length:22},(_,i)=>11+i).filter(n=>!identity.numbers.includes(n))[Number(id.slice(1))-1];
 const name=(id:string)=>identity.drivers[ids.indexOf(id)]??RIVAL_DRIVERS.find(d=>d.id===id)?.driver;
 const paints=useMemo(()=>result.configs.map(c=>({id:c.id,num:number(c.id),name:name(c.id)!,color:c.color})),[identity,save.seed]);
 const recent=report.filter(event=>racing&&event.end<=clock);
 const current=own.map(t=>q.find(qr=>qr.id===t.id)!);
 const broken=[save.engine,save.secondEngine].findIndex(e=>Object.values(e.parts).some(p=>p.damage>=1-p.hiddenTolerance));
 const last=season.history.at(-1);
 const summary=last?.pair?.map((d,i)=>(d.driver??identity.drivers[i])+' • '+(d.failed?'DNF':'P'+d.position)+' • '+d.points+' pts').join('   /   ');
 function step(t:number){
  if(!session)return;
  const next=ms(Math.min(t,max));
  if(next>=max)play(false);
  if(qual)setSession({...session,clock:next,phase:next>=max?'grid':'qualifying'});
  else setSession({...session,clock:next,lap:next>=max?result.laps:Math.max(...live(entries,next).map(t=>t.done))});
 }
 useEffect(()=>{
  if(!moving||!session)return;
  const timer=setTimeout(()=>step(clock+increment),interval);
  return ()=>clearTimeout(timer);
 },[moving,session,speed,scale]);
 useEffect(()=>{
  const pause=()=>{if(document.hidden||document.querySelector('dialog[open]'))play(false)};
  document.addEventListener('visibilitychange',pause);document.addEventListener('focusin',pause);
  return ()=>{document.removeEventListener('visibilitychange',pause);document.removeEventListener('focusin',pause)};
 },[]);
 const snap=result.runners[selectedIndex].snapshots[observed.done];
 useTrackSound(moving&&(qual||!observed.complete),config.engine,qual?8800:snap?.rpm??6700,qual?config.engine.boostTarget:snap?.boostBar??0,observed.inPit);
 useEffect(()=>{if(end||grid)cue('finish');else if(inBox)cue('pit')},[end,inBox,grid]);
 function update(i:number,patch:Partial<Strategy>){
   if(!session)return;
   const plans=opts.map((v,j)=>i===j?{...v,...patch}:v);
   setSession({...session,strategy:plans[0],second:plans[1]});
 }
 function gap(t:typeof leader){
  if(t.out)return 'DNF';
  if(t===leader)return t.done?formatLap(t.prev.time):'Líder';
  if(leader.distance-t.distance>=1)return '+'+Math.floor(leader.distance-t.distance)+' VOL';
  if(leader.complete&&t.complete)return '+'+(t.prev.time-leader.prev.time).toFixed(3);
  const ref=entries[leader.index].times[t.done];
  if(!ref)return '—';
  const passed=passage(ref,t.progress,entries[leader.index].stall);
  return '+'+Math.max(0,clock-passed).toFixed(3);
 }
 const lap=Math.min(track.laps,leader.done+1);
 const fastest=Math.min(...q.map(d=>d.best));
 const boxList=racing?timing.filter(d=>d.inPit):[];
 function follow(id:string){
   showMotors(false);if(ids.includes(id)){watch(ids.indexOf(id));pick('')}else pick(id);
   setZoom(true);
 }
 return <div className="race-console dual weekend">
 <div className="toolbar">
  <strong>{racing?'Volta '+lap+' / '+track.laps:grid?'Grid de largada':'Classificação'}</strong>
  <span>{end?'Bandeirada':grid?'Pole • '+name(starting[0].id):session?(running?'Ao vivo':'Pausa')+' • '+(clock?formatLap(clock):'0:00.000'):`${track.km.toLocaleString('pt-BR')} km • ${track.baseTempC} °C • ${track.stress>=.84?"Alta velocidade":track.stress<.68?"Técnica":"Mista"}`}</span>
  {racing&&<button className="chip" onClick={()=>timesView(!showTimes)}>{showTimes?'Diferenças':'Tempos totais'}</button>}
  {!session?left>0?<button className="btn btn-primary" onClick={()=>advanceDays(left)}>Avançar {left} dias até o GP</button>:
   broken>=0?<button className="btn btn-primary" onClick={()=>setScreen('garage')}>Revisar carro #{identity.numbers[broken]}</button>:
   <button className="btn btn-primary" onClick={()=>{setSession({lap:0,clock:0,phase:'qualifying',strategy:opts[0],second:opts[1]});play(true)}}>Iniciar classificação</button>:
   grid?<button className="btn btn-primary" onClick={()=>{setSession({...session,phase:'race',clock:0});rate(1);showMotors(false);setLights(1);play(true)}}>Largar</button>:
   end?<button className="btn btn-primary" onClick={()=>{play(false);recordRaceResult()}}>Registrar resultados</button>:
   <><button className="btn btn-primary" onClick={()=>play(!running)}>{running?'Pausar':'Continuar'}</button>
   {[1,2,4,8].map(v=><button className="chip" key={v} aria-pressed={v===speed} onClick={()=>rate(v)}>{v}×</button>)}
   <button className="btn btn-cream" onClick={()=>{setLights(0);step(max)}}>{qual?'Ver grid final':'Até a chegada'}</button></>}
 </div>
 {!session&&summary&&<div className="radio">Último GP • {summary}</div>}
 {!session&&team.sponsorUntil===season.round&&<div className="radio">{team.sponsor} • Última prova do contrato</div>}
 {!session&&!team.sponsor&&<button className="radio" onClick={()=>setScreen('finance')}>Sem patrocínio • Escolher patrocinador em Finanças →</button>}
 <div className="broadcast">
 <div className="tower">
 <div className="row"><b>POS</b><b>PILOTO</b><b>{racing?showTimes?'TOTAL':'DIFERENÇA':'MELHOR'}</b><b>{racing?'ÚLTIMA':'GAP'}</b><b>{racing?'BOX':'VOL'}</b></div>
 {!racing?q.map((d,j)=><button title={'Acompanhar '+name(d.id)} onClick={()=>follow(d.id)} className={'row '+(ids.includes(d.id)?'mine':'')} key={d.id}>
 <b>{isFinite(d.best)?'P'+(j+1):'—'}</b><strong><i style={{background:paints.find(p=>p.id===d.id)?.color}}/>#{number(d.id)} {name(d.id)}</strong><b>{isFinite(d.best)?formatLap(d.best):'—'}</b>
 <span>{!isFinite(d.best)?'—':j?'+'+(d.best-fastest).toFixed(3):'POLE'}</span><b>{d.count}/3</b></button>):
 timing.map((t,j)=><button key={t.id} title={'Acompanhar '+name(t.id)} onClick={()=>follow(t.id)} className={'row '+(ids.includes(t.id)?'mine ':'')+(t.inPit?'stopping':'')}>
 <b>{t.out?'—':'P'+(j+1)}</b><strong><i style={{background:paints.find(p=>p.id===t.id)?.color}}/>#{number(t.id)} {name(t.id)}</strong><b>{showTimes?formatLap(t.prev?.time??0):gap(t)}</b>
 <span>{t.inPit?t.remaining.toFixed(1)+' s':t.prev?formatLap(t.prev.lapTime):'—'}</span><b>{t.inPit?'PIT':t.stops}</b></button>)}
 </div>
 <div className="tv-panel">
 <div className="director"><b>#{number(observed.id)} {name(observed.id)} • {config.profile.layout} {config.profile.turboCount?'turbo':'aspirado'}</b>
 <button className="chip" aria-pressed={!zoom} onClick={()=>{setZoom(false);showMotors(false)}}>Circuito</button>
 <button className="chip" aria-pressed={zoom} onClick={()=>{setZoom(true);showMotors(false)}}>Câmera</button>
 <button className="chip" aria-pressed={motors} onClick={()=>showMotors(!motors)}>Motores</button></div>
 {motors?<div className="motor-table">
 <div><b>Equipe</b><b>Motor</b><b>Pressão</b><b>Potência</b><b>Corte</b></div>
 {result.configs.filter((_,i)=>i%2===0).map(c=><div key={c.id}><strong>{c.team}</strong><span>{c.profile.label}</span><span>{c.profile.turboCount?Math.min(c.profile.boostCap,c.engine.boostTarget).toFixed(1)+' bar':'—'}</span><b>{Math.round(c.power)} cv</b><span>{c.profile.redlineRpm} rpm</span></div>)}
 <small>Potência de bancada. Peso, estilo, temperatura e desgaste também afetam o ritmo.</small>
 </div>:<div className="circuit tv">
 {lights>0&&<div className="grid-signals" role="status" aria-label={lights===6?'Largada':'Preparar para largada'}>
   {[1,2,3,4,5].map(n=><i key={n} className={lights===6?'go':n<=lights?'red':''}/>)}
 </div>}
 <Circuit track={track.id} entries={entries} cars={paints} phase={phase} clock={racing||qual?clock:0} focus={observed.id} zoom={zoom} moving={moving}/></div>}
 <div className="feed">{boxList.length?boxList.map(d=><span key={d.id}>#{number(d.id)} • {d.waiting?'Fila':d.parked?'Troca':'Pit lane'} • {d.remaining.toFixed(1)} s</span>):recent.length?<span>Box • {name(recent[0].id)} • +{recent[0].pit.toFixed(2)} s • P{recent[0].before} → P{recent[0].after}</span>:<span>Selecione um piloto na tabela para seguir o carro.</span>}</div>
 </div></div>
 <div className="duo">{own.map((t,i)=>{
 const driver=save.roster.find(d=>d.name===identity.drivers[i])!;
 const s=cars[i].snapshots[t.done-1],strategy=opts[i],d=current[i];
 const target=t.done+(t.progress<.65?1:2);
 const pending=strategy.stops[target];
 const pace=strategy.pace[t.done+2]??strategy.pace[t.done+1]??s?.pace??'normal';
 const pos=racing?timing.indexOf(t)+1:q.indexOf(d)+1;
 const tyre=t.tyre??strategy.start;
 const committed=!!strategy.stops[t.done+1]&&t.progress>=.65&&t.progress<=pitAt&&!t.inPit;
 return <section key={i} className="pit-card">
 <header><b>#{identity.numbers[i]} • {driver.name}</b><strong>{t.out?'DNF':!racing&&!isFinite(d.best)?'—':'P'+pos}</strong>
 <button className="chip" disabled={t.out} aria-pressed={observed.id===ids[i]} onClick={()=>follow(ids[i])}>Foco</button></header>
 {!racing?<><div className="line2"><b>{grid?'Melhor volta':d.count===3?'Finalizou':'Tentativa '+(d.count+1)+' / 3'}</b><b>{grid||d.count===3?formatLap(d.best):formatLap(d.elapsed)}</b></div>
 <div className="sectors">{[0,1,2].map(j=>{
 const split=grid?qualifying.entries[i].attempts.find(a=>ms(a[0]+a[1]+a[2])===d.best)?.[j]:d.split[j];
 return <b key={j}>S{j+1}　{split?.toFixed(3)??'—'}</b>})}</div>
 <progress max={1} value={d.count===3?1:d.progress}/>
 {grid&&<div className="toolbar">Largada {compounds.map(v=><button key={v} className="chip" aria-pressed={v===strategy.start} onClick={()=>update(i,{start:v})}>{v}</button>)}</div>}
 </>:<>
 <div className="line2"><b className="compound-label" data-compound={tyre}>{tyre} • {t.changed?100:s?.tyreLife??100}%</b><span>{t.done} voltas • {t.stops} paradas</span></div>
 <progress value={t.progress} max={1}/>
 <small>{styles[driver.style]} • {driver.kg} kg • Desgaste {Math.round((s?.maxDamage??0)*100)}%</small>
 <p role="status">{t.out?cars[i].failureReport?.cause:t.complete?'Tempo total • '+formatLap(t.prev.time):t.inPit?(t.waiting?'Aguardando box':t.parked?'Troca de pneus':'Pit lane')+' • '+t.remaining.toFixed(1)+' s restantes':committed?'Entrada no box confirmada':pending?'Box na volta '+target+' • '+pending:t.prev?.pit?'Parada • '+t.prev.pit.toFixed(3)+' s':s&&s.tyreLife<23?'Pneus no limite. Entre nos boxes.':'Volta atual • '+formatLap(t.elapsed)}</p>
 {!t.complete&&<>
 <div className="toolbar">{compounds.map(v=><button key={v} className="chip" disabled={t.inPit||committed} aria-pressed={(pending??strategy.next??'médio')===v} onClick={()=>update(i,{next:v,stops:pending?{...strategy.stops,[target]:v}:strategy.stops})}>{v}</button>)}
 <button className="btn btn-sm btn-primary" disabled={t.inPit||committed||target>track.laps} onClick={()=>{
 const stops={...strategy.stops};if(pending)delete stops[target];else stops[target]=strategy.next??'médio';update(i,{stops});
 }}>{pending?'Cancelar parada':'Chamar ao box'}</button></div>
 <div className="toolbar">Ritmo {rhythms.map(r=><button key={r} className="chip" aria-pressed={pace===r} onClick={()=>update(i,{pace:{...strategy.pace,[t.done+2]:r}})}>{r}</button>)}</div>
 </>}
 </>}
 </section>
 })}</div>
 {recent.length>0&&<details className="radio pit-report">
 <summary>Última parada • {name(recent[0].id)} • {recent[0].pit.toFixed(3)} s • P{recent[0].before} → P{recent[0].after}　/　Ver histórico ({recent.length})</summary>
 {recent.map(r=><p key={r.id+r.lap}>Volta {r.lap}　#{number(r.id)} {name(r.id)} • {r.tyre} • Via {r.lane.toFixed(2)} s • Troca {r.service.toFixed(2)} s • Perda +{r.pit.toFixed(3)} s {r.queue>0?'(fila de '+r.queue.toFixed(3)+' s)':''} • P{r.before} → P{r.after}</p>)}
 </details>}
 <small>{racing?'Total na última passagem • posições relativas • o ritmo muda na próxima volta. A chamada fecha a 65% da volta.':grid?'Escolha os pneus da corrida. A posição de largada já está definida.':'A melhor das três voltas define o grid. O acerto fica fixo até o fim do GP.'}</small>
 </div>
}
