import {Helmet} from '@/art/Helmet';
import {useState,useRef} from 'react';
import {useAppStore} from '@/game/state/store';
import {benefits,contract,styles,type Driver} from '@/game/state/drivers';
import {servicePrice} from '@/game/sim/economy';
import {getEngineProfile} from '@/game/sim';
import {getInstalledSpecs,wear} from '@/game/state/engine';
import {money} from '@/app/presentation';
import {STRUCTURE_SLOTS} from '@/game/types';
import {ScreenFrame} from '@/ui/ScreenFrame';
import {Tag} from '@/ui/Tag';
import {CarTopView} from './CarTopView';

function Profile({d}:{d:Driver}){
 return <div className="bio">
 <Helmet driver={d.name}/>
 <div><b>{styles[d.style]}</b> • {d.kg} kg • Técnica {d.skill} • Moral {d.morale}/100</div>
 <small>{benefits[d.style]} • {d.wins} vitórias em {d.starts} GPs</small>
 <details><summary>Histórico por equipe</summary>{d.history.map((h,i)=><p key={i}>{h.team} • {h.wins} vitórias em {h.starts} GPs • {styles[h.style]} • Moral {h.morale}</p>)}</details>
 </div>
}
export function GarageScreen(){
 const s=useAppStore(x=>x.save);
 const [seat,pick]=useState(0);
 const modal=useRef<HTMLDialogElement>(null);
 const [proposal,offer]=useState('');
 const [message,show]=useState('');
 const drivers=s.identity.drivers;
 return <ScreenFrame title="Garagem da equipe" eyebrow="PILOTOS / MANUTENÇÃO"
   tags={<Tag tone="navy">{getEngineProfile(s.engine,getInstalledSpecs(s.engine)).label}</Tag>}
   footerLeft={`F1 CLASS • TEMPORADA ${s.season.year} • GARAGEM`} footerRight={s.identity.name}>
 <div className="paddock">
 <div className="bays">{[s.engine,s.secondEngine].map((e,i)=>{
 const d=s.roster.find(r=>r.name===drivers[i]);
 const cost=servicePrice(e,s.structure);
 const parts=Object.values(e.parts);
 const worst=parts.reduce((a,b)=>a.damage>b.damage?a:b);
 const worstStructure=STRUCTURE_SLOTS.map(slot=>s.structure.parts[slot]).reduce((a,b)=>a.damage>b.damage?a:b);
 return <article key={i}>
 <header><strong>#{s.identity.numbers[i]} {d?.name??'Vaga aberta'}</strong><button className="btn btn-primary btn-sm" onClick={()=>{pick(i);offer('');modal.current?.showModal()}}>{d?'Trocar piloto':'Contratar piloto'}</button></header>
 <CarTopView number={s.identity.numbers[i]} second={i===1}/>
 {d?<Profile d={d}/>:<div className="bio"><b>Sem piloto contratado</b><p>Compare os perfis e escolha quem vai correr no carro #{s.identity.numbers[i]}.</p></div>}
 <footer>
 <div className="wear-readings">{[worst,worstStructure].map((part,j)=>{
   const label=j?'Estrutura':parts.some(p=>p.damage>=1-p.hiddenTolerance)?'Motor avariado':'Motor';
   return <label key={label}>{label} • {wear(part)}
     <meter min={0} low={.45} high={.75} max={1} optimum={0} value={part.damage} aria-label={'Desgaste • '+label}/>
   </label>
 })}</div>
 <button className="chip" disabled={!cost||s.team.cash<cost} onClick={()=>{
 useAppStore.getState().resetEngineWear(i?'secondEngine':'engine');show('Revisão concluída no carro #'+s.identity.numbers[i]);
 }}>{cost>s.team.cash?'Saldo insuficiente':'Revisar'} • {money(cost)}</button></footer>
 </article>
 })}</div>
 <p role="status">{message||'A revisão cobra mão de obra, peças e desgaste da estrutura compartilhada (cobrada uma vez). Quanto mais caro o conjunto, mais cara a manutenção.'}</p>
 <dialog ref={modal} className="save-menu market">
 <div className="line2"><h2>Mercado • Carro #{s.identity.numbers[seat]}</h2><button className="chip" onClick={()=>modal.current?.close()}>Fechar</button></div>
 <p>Caixa {money(s.team.cash)} • Luvas pagas na assinatura. A folha por GP já inclui os dois pilotos.</p>
 {s.roster.filter(d=>!drivers.includes(d.name)).map(d=><section key={d.name}>
 <div className="line2"><h3>{d.name}</h3>
 <button className="btn btn-primary btn-sm" disabled={d.fee>s.team.cash} onClick={()=>{
 if(proposal!==d.name){offer(d.name);return}
 const save=contract(s,seat,d.name);
 if(save!==s){useAppStore.setState({save});show(d.name+' assumiu o carro #'+s.identity.numbers[seat]+'.');modal.current?.close()}
 }}>{d.fee>s.team.cash?'Saldo insuficiente':proposal===d.name?'Confirmar contratação':'Contratar'} • {d.fee?money(d.fee):'Sem luvas'}</button></div>
 <Profile d={d}/>
 </section>)}
 </dialog></div></ScreenFrame>
}
