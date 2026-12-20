import {useRef} from 'react';
import {cue,useLevels,volume,type Bus} from './mix';
export function Controls(){
 const dialog=useRef<HTMLDialogElement>(null);
 const levels=useLevels();
 const names={music:'Música',motor:'Motores',fx:'Efeitos'};
 return <>
 <button className="chip mixer-button" onClick={()=>dialog.current?.showModal()}>♫ Áudio</button>
 <dialog className="save-menu mixer" ref={dialog}>
 <div className="line2"><h2>Áudio</h2><button className="chip" onClick={()=>dialog.current?.close()}>Fechar</button></div>
 <strong>♫ Reta de Neon • F1 Class</strong>
 {(Object.keys(levels) as Bus[]).map(b=><label key={b}>
 <span className="line2">{names[b]}<b>{levels[b]}%</b></span>
 <input type="range" min="0" max="100" value={levels[b]} onChange={e=>volume(b,+e.target.value)} onPointerUp={()=>{if(b==='fx')cue('buy')}}/>
 </label>)}
 <small>A música diminui durante as corridas e as passadas de potência. Ajuste para 0% para silenciar cada canal.</small>
 </dialog>
 </>
}
