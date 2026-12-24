import wordmark from '@/art/wordmark.svg?inline';
import {Controls} from '@/audio/Controls';
import {adapt,models,createDefaultEngine,getInstalledSpecs} from '@/game/state/engine';
import {EngineSchematic} from '@/screens/Dyno/EngineSchematic';
import {getEngineProfile} from '@/game/sim/engineProfile';
import raceCar from '@/art/car.svg?inline';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {useAppStore} from '@/game/state/store';
import {createDefaultSave,defaultIdentity,deserialize,serialize,type SaveGame,type Identity} from '@/game/state/save';
import {cloudDelete,cloudEnabled,cloudMessage,cloudPull,cloudPush,cloudSession,cloudSignIn,cloudSignOut,cloudSignUp} from '@/game/state/cloud';
import {hashRaw,planSync,type SyncMark} from '@/game/state/cloudMerge';

const previews=models.map(id=>{
 const engine=adapt(createDefaultEngine(),id);
 return {preview:engine,profile:getEngineProfile(engine,getInstalledSpecs(engine))};
});
const key='f1class.historias.7';
let warning='';
type Archive={current:string;stories:Record<string,string>};
let archive:Archive={current:'1',stories:{}};
const listeners=new Set<()=>void>();
function subscribe(cb:()=>void){listeners.add(cb);return ()=>{listeners.delete(cb)}}
const cloudMarkKey='f1class.cloud.marks.7';
interface CloudView { email:string; msg:string; busy:boolean }
let cloudState:CloudView={email:'',msg:'',busy:false};
let marks:Record<string,SyncMark>=(()=>{try{return JSON.parse(localStorage.getItem(cloudMarkKey)||'{}')}catch{return {}}})();
let pushTimer:ReturnType<typeof setTimeout>|undefined;
let suppressPersist=false;
function notify(){listeners.forEach(f=>f())}
function setCloud(patch:Partial<CloudView>){cloudState={...cloudState,...patch};notify()}
function saveMarks(){try{localStorage.setItem(cloudMarkKey,JSON.stringify(marks))}catch{}}

/** Exclui uma carreira do navegador e, se conectado, também da nuvem. */
export async function deleteSave(id:string):Promise<void>{
 if(cloudEnabled()&&cloudState.email)await cloudDelete(id);
 clearTimeout(pushTimer);
 delete marks[id];saveMarks();
 delete archive.stories[id];
 if(id===archive.current){
  const next=Object.keys(archive.stories)[0];
  archive.current=next??crypto.getRandomValues(new Uint32Array(3)).join('-');
  const raw=next?archive.stories[next]:serialize(createDefaultSave(crypto.getRandomValues(new Uint32Array(1))[0]));
  suppressPersist=true;
  try{useAppStore.getState().load(raw)}finally{suppressPersist=false}
 }
 try{localStorage.setItem(key,JSON.stringify(archive));warning=''}
 catch{warning='Sem espaço ou armazenamento bloqueado. Exporte a história antes de sair.'}
 notify();
}

function queueCloudPush(){
 if(!cloudEnabled()||!cloudState.email)return;
 const raw=archive.stories[archive.current];
 if(!raw||marks[archive.current]?.hash===hashRaw(raw))return;
 clearTimeout(pushTimer);
 pushTimer=setTimeout(()=>{void sendCurrent()},1200);
}
async function sendCurrent(){
 const id=archive.current,raw=archive.stories[id];
 if(!raw||!cloudState.email)return;
 try{
  const at=await cloudPush(id,raw);
  marks[id]={hash:hashRaw(raw),remoteAt:Date.parse(at)};
  saveMarks();
 }catch(err){setCloud({msg:'Falha ao enviar: '+cloudMessage(err)})}
}
async function syncFromCloud(){
 const remote=await cloudPull();
 const valid=remote.filter(story=>{try{deserialize(story.raw);return true}catch{return false}});
 const plan=planSync(archive.stories,valid,marks);
 const previous=archive.stories[archive.current];
 archive.stories=plan.stories;
 marks=plan.marks;
 saveMarks();
 try{localStorage.setItem(key,JSON.stringify(archive))}catch{}
 if(plan.stories[archive.current]&&plan.stories[archive.current]!==previous)
  useAppStore.getState().load(plan.stories[archive.current]);
 for(const id of plan.push){
  const at=await cloudPush(id,archive.stories[id]);
  marks[id]={hash:hashRaw(archive.stories[id]),remoteAt:Date.parse(at)};
 }
 saveMarks();
 setCloud({msg:`Sincronizado: ${Object.keys(archive.stories).length} carreiras.`});
}
async function restoreCloud(){
 if(!cloudEnabled())return;
 try{
  const session=await cloudSession();
  if(!session)return;
  setCloud({email:session.email});
  await syncFromCloud();
 }catch(err){setCloud({msg:'Nuvem indisponível: '+cloudMessage(err)})}
 notify();
}
function persist(){
 archive.stories[archive.current]=useAppStore.getState().exportSave();
 try{localStorage.setItem(key,JSON.stringify(archive));warning=''}
 catch{warning='Sem espaço ou armazenamento bloqueado. Exporte a história antes de sair.'}
 queueCloudPush();
 notify();
}
export function boot(){
 try{
   const raw=localStorage.getItem(key)??localStorage.getItem('f1class.historias.6');
   if(raw){
     const disk:Archive=JSON.parse(raw);
     if(!disk.stories||typeof disk.stories!=='object'||Array.isArray(disk.stories))throw Error();
     archive=disk;
     try{useAppStore.getState().load(disk.stories[disk.current])}
     catch{
       archive.current=crypto.getRandomValues(new Uint32Array(3)).join('-');
       warning='História atual incompatível. Abra outra em Histórias ou importe uma cópia.';
     }
   }else{
     const old=localStorage.getItem('f1class.carreira.v4');
     if(old){useAppStore.getState().load(old);persist()}
   }
 }catch{
   try{const raw=localStorage.getItem(key);if(raw)localStorage.setItem(key+'.backup',raw)}catch{ }
   warning='Não foi possível abrir os dados locais. Importe uma cópia JSON.'
 }
 useAppStore.subscribe((s,p)=>{if(s.save!==p.save&&!suppressPersist)persist()});
 void restoreCloud();
}
function start(save:SaveGame){
 const raw=serialize(save);
 deserialize(raw);
 archive.current=crypto.getRandomValues(new Uint32Array(3)).join('-');
 useAppStore.getState().load(raw);
}
export function Partida(){
 const modal=useRef<HTMLDialogElement>(null);
 const [mode,set]=useState<'list'|'edit'|'new'|'copy'>('list');
 const [form,fill]=useState<Identity>(defaultIdentity);

 const [msg,show]=useState('');
 const error=useSyncExternalStore(subscribe,()=>warning);
 const cloud=useSyncExternalStore(subscribe,()=>cloudState);
 const [cloudEmailInput,cloudEmailSet]=useState('');
 const [cloudPass,cloudPassSet]=useState('');
 const [visiblePassword,revealPassword]=useState(false);
 const [accountView,setAccountView]=useState(false);
 const clearPassword=()=>{cloudPassSet('');revealPassword(false)};
 const save=useAppStore(s=>s.save);
 const current=archive.current;
 const has=!!archive.stories[current];
 const [welcome,enter]=useState(true);
 const [block,choose]=useState('block-v6t');
 useEffect(()=>{modal.current?.showModal()},[]);
 const close=()=>{clearPassword();setAccountView(false);enter(false);modal.current?.close()};
 function edit(m:'new'|'copy'|'edit'){
   revealPassword(false);show('');set(m);choose('block-v6t');
   fill(m==='new'?{...defaultIdentity(),name:'',story:'Carreira '+(Object.keys(archive.stories).length+1)}:
     {...save.identity,story:m==='copy'?save.identity.story.slice(0,22)+' (cópia)':save.identity.story});
 }
 function submit(){
   try{
   const inputs=modal.current?.querySelectorAll<HTMLInputElement>('.edit-team input');
   if(!form.manager.trim()||!form.name.trim()){
     inputs?.[!form.manager.trim()?0:2]?.focus();
     show(!form.manager.trim()?'Preencha seu nome para continuar.':'Preencha o nome da equipe para continuar.');
     return;
   }
   if(form.numbers.some(n=>!Number.isInteger(n)||n<1||n>99)||form.numbers[0]===form.numbers[1])return show('Escolha dois números diferentes entre 1 e 99.');
   const identity={...form,manager:form.manager.trim(),story:form.story.trim()||form.name.trim(),name:form.name.trim(),drivers:form.drivers.map(x=>x.trim()) as [string,string]};
   if(!identity.manager||!identity.story||!identity.name||identity.drivers.some(x=>!x)||identity.drivers[0]===identity.drivers[1])return show('Preencha seu nome, a equipe e a história.');
   if(mode==='edit')useAppStore.setState({save:{...save,identity}});
   else if(mode==='new'){
     const fresh=createDefaultSave(crypto.getRandomValues(new Uint32Array(1))[0]);
     start({...fresh,identity,engine:adapt(fresh.engine,block),secondEngine:adapt(fresh.secondEngine,block)});
     useAppStore.getState().setScreen('garage');
   }else start({...save,identity});
   close();
   }catch(err){
     show('Não foi possível abrir a carreira. '+(err instanceof Error?err.message:'Tente novamente.'));
   }
 }
 async function doAuth(kind:'in'|'up'){
  setCloud({busy:true,msg:''});
  try{
   const session=kind==='in'
    ? await cloudSignIn(cloudEmailInput,cloudPass)
    : await cloudSignUp(cloudEmailInput,cloudPass);
   clearPassword();
   if(!session.confirmed){
    setCloud({msg:'Conta criada. Confira seu e-mail para confirmar a conta antes de entrar.'});
    return;
   }
   setCloud({email:session.email});
   await syncFromCloud();
   setAccountView(false);
  }catch(err){setCloud({msg:cloudMessage(err)})}
  finally{setCloud({busy:false})}
 }
 async function doSync(){
  if(!cloud.email)return;
  setCloud({busy:true,msg:''});
  try{await syncFromCloud()}catch(err){setCloud({msg:cloudMessage(err)})}
  finally{setCloud({busy:false})}
 }
 async function removeStory(id:string,name:string){
  const scope=cloudEnabled()&&cloud.email?' do navegador e da nuvem':' do navegador';
  if(!confirm(`Excluir "${name}"? O progresso${scope} será apagado e não pode ser recuperado.`))return;
  show('');setCloud({msg:''});
  try{await deleteSave(id);show(`Carreira "${name}" excluída${scope}.`)}
  catch(err){const text='Falha ao excluir: '+cloudMessage(err);show(text);setCloud({msg:text})}
 }
 async function doSignOut(){
  setCloud({busy:true,msg:''});
  try{await cloudSignOut();setCloud({email:'',msg:'Sessão encerrada. Os saves locais foram mantidos.'})}
  catch(err){setCloud({msg:cloudMessage(err)})}
  finally{setCloud({busy:false})}
 }
 return <>
 {error&&<div className="save-alert">{error}</div>}
 <button className="btn btn-primary btn-sm" onClick={()=>{set('list');show('');modal.current?.showModal()}}>Saves • Histórias</button>
 <dialog className={'save-menu archive '+(welcome?'welcome ':'')+(mode==='list'?'entry-menu':'')} aria-label="F1 Class • Carreiras" ref={modal} onClose={clearPassword} onCancel={e=>{if(welcome)e.preventDefault()}}>
 {welcome&&<div className="career-head"><div><small>1985  /  ERA DE OURO</small><h1><img src={wordmark} alt="F1 CLASS"/></h1><strong>Carreira de chefe de equipe</strong></div><img className="title-car" src={raceCar} alt=""/></div>}
 {mode==='list'?<>
 {!welcome&&<div className="line2"><h2>Saves e histórias</h2><button className="chip" onClick={close}>Fechar</button></div>}
 {cloudEnabled()&&<div className="entry-switch" role="group" aria-label="Área de acesso">
   <button type="button" aria-pressed={!accountView} onClick={()=>{revealPassword(false);setAccountView(false)}}>Carreiras</button>
   <button type="button" aria-pressed={accountView} onClick={()=>setAccountView(true)}>{cloud.email?'Minha conta':'Entrar na conta'}</button>
 </div>}
 <div className={'entry-layout'+(cloudEnabled()?' with-cloud':'')+(accountView?' show-account':'')}>
 <section className="local-careers">
   <h2><i aria-hidden="true"/>Minhas carreiras</h2>
   <p>{error||'O jogo salva seu progresso automaticamente neste navegador.'}</p>
   {!has&&<div className="empty-career">
     <svg width="40" height="36" viewBox="0 0 20 18" fill="currentColor" aria-hidden="true">
       <path d="M1 1h2v16H1zM4 1h15v10H4z"/><path fill="#fff7e5" d="M4 1h5v5H4zm10 0h5v5h-5zM9 6h5v5H9z"/>
     </svg>
     <b>Seu primeiro grid</b><span>Crie uma equipe ou importe uma carreira.</span>
   </div>}
 <div className="stories">{Object.entries(archive.stories).sort(([a],[b])=>Number(b===current)-Number(a===current)).map(([id,raw])=>{
   let s;
   try{s=deserialize(raw)}catch{return <div key={id} className="story"><span>História incompatível</span><button className="chip story-delete" type="button" onClick={()=>void removeStory(id,'incompatível')}>Excluir</button></div>}
   return <div key={id} className="story">
    <button className="story-open" type="button" onClick={()=>{archive.current=id;useAppStore.getState().load(raw);close()}}>
     <i style={{background:s.identity.color}}/><span><b>{s.identity.name}</b><small>{s.identity.manager} • {s.identity.story}</small><small>{s.season.year} • Dia {s.day} • {s.season.history.length} {s.season.history.length===1?'prova':'provas'} {s.session?.phase==='qualifying'?' • Classificação':s.session?.phase==='grid'?' • Grid':s.session?' • Volta '+s.session.lap:''}</small></span>
     <strong>{id===current?'CONTINUAR':'ABRIR'}</strong>
    </button>
    <button className="chip story-delete" type="button" title="Excluir carreira" aria-label={'Excluir '+s.identity.story} onClick={()=>void removeStory(id,s.identity.story)}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M1 4h14M6 4V2h4v2M3 4l1 10h8l1-10M6.5 6v6m3-6v6"/></svg>
    </button>
   </div>
 })}</div>
 <div className="toolbar story-actions"><button className="btn btn-primary" onClick={()=>edit('new')}>Nova carreira</button>{has&&<>
 <button className="btn btn-cream" onClick={()=>edit('edit')}>Personalizar equipe</button>
 <button className="btn btn-cream" onClick={()=>edit('copy')}>Duplicar</button></>}</div>
 <div className="toolbar file-actions">{has&&<button className="chip" onClick={()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([serialize(save)],{type:'application/json'}));
   a.download=save.identity.story+'-'+save.season.year+'-dia'+save.day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }}>Exportar JSON</button>}
 <Controls/>
 <label className="read-story">Importar JSON
 <input type="file" accept=".json" onChange={async e=>{
   const file=e.target.files?.[0];e.target.value='';
   if(!file)return;
   try{const old=deserialize(await file.text());old.identity.story=old.identity.story.slice(0,24)+' • importada';start(old);close()}
   catch{show('Arquivo incompatível. A história atual foi mantida.')}
 }}/></label></div>
 </section>
 {cloudEnabled()&&<section className="cloud-panel">
   <h2><svg viewBox="0 0 24 18" width="28" height="21" fill="currentColor" aria-hidden="true">
     <path d="M7 1h8v2h3v4h3v2h2v6h-2v2H3v-2H1V9h2V7h2V3h2Z"/>
     <path fill="#1c263b" d="M11 5h2v2h2v2h2v2h-4v4h-2v-4H7V9h2V7h2Z"/>
   </svg>{cloud.email?'Conta conectada':'Conta na nuvem'}</h2>
   {cloud.email?<div className="cloud-account">
     <p>{cloud.email}</p>
     <button className="btn btn-primary" disabled={cloud.busy} onClick={()=>void doSync()}>Sincronizar agora</button>
     <button className="btn cloud-alt" disabled={cloud.busy} onClick={()=>void doSignOut()}>Sair da nuvem</button>
   </div>:<>
     <p>Entre para sincronizar suas carreiras entre dispositivos.</p>
     <form className="cloud-form" onSubmit={e=>{
       e.preventDefault();
       if(cloud.busy||!cloudEmailInput.trim()||!cloudPass)return;
       const submitter=(e.nativeEvent as SubmitEvent).submitter;
       void doAuth(submitter?.getAttribute('value')==='up'?'up':'in');
     }}>
       <label>E-mail<input type="email" name="email" autoComplete="username" required placeholder="nome@exemplo.com" value={cloudEmailInput} onChange={e=>cloudEmailSet(e.target.value)}/></label>
       <div className="cloud-password">
         <label>Senha<input type={visiblePassword?'text':'password'} name="password" autoComplete="current-password" required placeholder="Sua senha" value={cloudPass} onChange={e=>cloudPassSet(e.target.value)}/></label>
         <button type="button" aria-label={visiblePassword?'Ocultar senha':'Mostrar senha'} onClick={()=>revealPassword(!visiblePassword)}>
           <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" strokeWidth="2" aria-hidden="true">
             <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>{visiblePassword&&<path d="M3 3L21 21"/>}
           </svg>
         </button>
       </div>
       <button className="btn btn-primary" type="submit" value="in" disabled={cloud.busy}>{cloud.busy?'Aguarde…':'Entrar'}</button>
       <button className="btn cloud-alt" type="submit" value="up" disabled={cloud.busy}>Criar conta</button>
     </form>
   </>}
   {cloud.msg&&<small role="status">{cloud.msg}</small>}
 </section>}
 </div>
 </>:<>
 <div className="line2"><h2>{mode==='edit'?'Personalizar equipe':mode==='copy'?'Criar uma cópia':'Nova história'}</h2>
 {!welcome&&<button className="chip" onClick={close}>Fechar</button>}</div>
<div className="edit-team" role="group" aria-label="Dados da carreira" onKeyDown={e=>{
   if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.target instanceof HTMLInputElement&&e.target.type==='text'){
     e.preventDefault();submit();
   }
 }}>
 {msg&&<b style={{gridColumn:'1/-1',color:'#922f20'}} role="alert">{msg}</b>}
 <label>Seu nome *<input required maxLength={25} value={form.manager} onChange={e=>fill({...form,manager:e.target.value})}/></label>
 <label>História<input placeholder="Nome da equipe" maxLength={36} value={form.story} onChange={e=>fill({...form,story:e.target.value})}/></label>
 <label>Equipe *<input required maxLength={24} value={form.name} onChange={e=>fill({...form,name:e.target.value})}/></label>
 {mode==='new'&&<div className="choose-model"><b>Motor da equipe</b><div>{models.map((id,i)=>
 <button type="button" key={id} aria-pressed={block===id} onClick={()=>choose(id)}><EngineSchematic {...previews[i]}/>{['L4 Turbo 1.5','V6 Turbo 1.5','V8 Aspirado 3.0'][i]}</button>)}</div>
 <small>Você começa com duas vagas e o laboratório vazio. Contrate os pilotos na garagem.</small></div>}
 <label>Cor da equipe<input type="color" value={form.color} onChange={e=>fill({...form,color:e.target.value})}/></label>
 {form.numbers.map((n,i)=><label key={i}>Número do carro {i+1}<input type="number" min="1" max="99" value={n||''} onChange={e=>{
 const numbers:[number,number]=[...form.numbers];numbers[i]=Number(e.target.value);fill({...form,numbers});
 }}/></label>)}
 <div className="toolbar">{['#e4442d','#1560bb','#218358','#eaac16','#884bdd','#212a41'].map(c=><button key={c} type="button" aria-label={c} aria-pressed={form.color===c} className="paint" style={{background:c}} onClick={()=>fill({...form,color:c})}/>)}</div>
 <button type="button" onClick={submit} className="btn btn-primary">{mode==='edit'?'Salvar alterações':mode==='new'?'Iniciar carreira':'Criar cópia'}</button><button type="button" className="chip" onClick={()=>{show('');set('list')}}>Voltar</button>
 </div></>}
 {mode==="list"&&msg&&<b role="alert">{msg}</b>}
 </dialog></>
}
