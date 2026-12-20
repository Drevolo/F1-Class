import {useAppStore} from '@/game/state/store';
import {cue,initAudio} from './mix';
export function listen(){
 initAudio();
 useAppStore.subscribe((state,previous)=>{
  const a=previous.save,b=state.save;
  if(state.revision!==previous.revision)return cue('save');
  if(state.screen!==previous.screen)return cue('select');
  if(a===b)return;
  if(b.purchaseCount>a.purchaseCount)return cue('buy');
  if(a.inventory!==b.inventory){if(b.inventory.length>=a.inventory.length)cue('install');return}
  if(b.identity.drivers.join()!==a.identity.drivers.join())return cue('hire');
  if(b.team.sponsor!==a.team.sponsor)return cue('sponsor');
  if(b.day!==a.day)return cue(Object.keys(b.research).some(k=>b.research[k].status==='done'&&a.research[k]?.status!=='done')?'done':'day');
  if(b.research!==a.research)return cue('research');
  if(b.team.partsCost>a.team.partsCost)return cue('service');
  if(b.session&&!a.session)return cue('start');
 });
}
