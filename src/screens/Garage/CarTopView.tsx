import {usePaint} from '@/app/Team';
import floor from '@/art/floor.svg?inline';
import open from '@/art/open.svg?inline';
import mechanic from '@/art/mechanic.svg?inline';
import {livery} from '@/art/number';

import { useState } from 'react';

export function CarTopView({number,second}: {number:number;second:boolean}) {
  const style=usePaint();
  const [exposed, set] = useState(false);
  return <button className="box-stage" style={{backgroundImage:'url('+JSON.stringify(floor)+')'}} onClick={()=>set(!exposed)}>
    <img style={style} src={exposed ? open : livery(number,second)} alt={'Carro '+number} className={exposed?'uncovered':'covered'}/>
    {[[31,23],[56,15],[65,60],[28,67],[38,85],[58,86],[29,45]].map(([x,y],i)=>
      <img key={i} alt="" src={mechanic} style={{left:x+'%',top:y+'%',width:'4%',animationDelay:i*0.3+'s'}} className="mechanic"/>)}
    <span>{exposed?'Colocar carenagem':'Expor motor'}</span>
  </button>;
}
