import {useState} from 'react';
import {useAppStore} from '@/game/state/store';
import {projects,project,activeProjects,capacity,raceDay,reason} from '@/game/data/development';
import {ScreenFrame} from '@/ui/ScreenFrame';
import {Panel} from '@/ui/Panel';
import {Tag} from '@/ui/Tag';
import {money} from '@/app/presentation';

export function RndScreen(){
 const {research:r,team,day,season}=useAppStore(s=>s.save);
 const active=activeProjects(r),limit=capacity(r);
 const [area,set]=useState('Todos');
 const [msg,show]=useState('');
 const start=useAppStore(s=>s.startResearch);
 const time=raceDay(season.round)-day;
 const completed=projects.filter(p=>r[p.id]?.status==='done').length;
 return <ScreenFrame title="Pesquisa e desenvolvimento" eyebrow="LABORATÓRIO • PROGRAMA DA EQUIPE" tags={<Tag tone="navy">{completed} / {projects.length} CONCLUÍDOS</Tag>} footerLeft="P&D • EQUIPE" footerRight={money(team.researchCost??0)+' INVESTIDOS'}>
 <Panel title={'Bancadas • '+active.length+' / '+limit} right={<Tag tone="yellow">{money(team.cash)}</Tag>}>
 <div className="benches">{Array.from({length:limit},(_,i)=>{
 const p=active[i];if(!p)return <div key={i}><b>Bancada 0{i+1} • Livre</b><p>Escolha um projeto disponível.</p></div>;
 const pct=r[p.id].progress,days=Math.ceil((100-pct)*p.days/100-.00001);
 return <div key={i}><b>{p.title} • {Math.floor(pct)}%</b><progress value={pct} max={100}/>
 <span>Faltam {days} dia(s) • {days>time?'após o próximo GP':'entrega no dia '+(day+days)}</span></div>
 })}</div>
 <p role="status">{msg||'Avance os dias na barra superior. Os projetos continuam após a corrida. Amplie a capacidade em Infraestrutura.'}</p>
 </Panel>
 <div className="toolbar areas">{['Todos','Disponíveis','Mecânica','Combustão','Térmica','Infraestrutura'].map(a=><button key={a} className="chip" aria-pressed={area===a} onClick={()=>set(a)}>{a}</button>)}</div>
 <div className="labs">{projects.filter(p=>area==='Todos'||p.area===area||(area==='Disponíveis'&&!r[p.id]&&p.needs.every(id=>r[id]?.status==='done'))).map(p=>{
 const state=r[p.id]?.status,req=reason(p,r,team.cash);
 return <section key={p.id} className={'lab '+(state??(req?'closed':'free'))}>
 <div className="line2"><small>{p.area}</small><strong>{p.days} dias • {money(p.cost)}</strong></div>
 <h3>{p.title}</h3><p>{p.effect}</p>
 <small>{p.needs.length?'Base • '+p.needs.map(id=>project(id).title).join(' + '):'Pesquisa inicial'}</small>
 <button className="btn btn-primary" disabled={!!state||!!req} onClick={()=>show(start(p.id).message)}>
 {state==='done'?'✓ Concluído':state==='active'?'Em pesquisa • '+Math.floor(r[p.id].progress)+'%':req?'🔒 '+req:'Iniciar pesquisa'}</button>
 </section>
 })}</div></ScreenFrame>;
}
