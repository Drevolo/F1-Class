import type {HandlingProfile} from './handling';
import type {EngineProfile} from './engineProfile';
import type {EngineConfig,PartSpec,StructureConfig} from '../types';
import {STRUCTURE_SLOTS} from '../types';
import {getPartById} from '../data/parts';
import {clamp} from './clamp';
import {powerOverstress,tractionCapacity,wheelspin} from './stress';

// Fictional 1985 engine families. These parameters are for game balance.
export function targets(p:EngineProfile,rpm:number,bar:number){
 const cc=p.displacementL*1000/p.cylinders;
 const turbo=p.aspiration==='turbo';
 const afr=turbo?clamp(12.95-.37*bar-(cc-250)*.001,11.35,12.95):13.05;
 const spark=(turbo?31:32)+(cc-250)*.012-(turbo?bar*2.45:0)+clamp((rpm-8200)/1250,-5,2);
 return {afr,spark};
}
export function trims(p:EngineProfile,specs:PartSpec[]){
 const maxRpm=Math.floor(p.hardwareRpm/100)*100;
 const piston=specs.find(s=>s.slot==='pistons')?.boostMax||p.boostCap;
 function make(fast:boolean){
  const target=p.cylinders===4?1.5:1.8;
  const boostTarget=Math.floor(10*Math.min(p.boostCap,fast?piston+.25:piston*.87,fast?target+1.4:target)+.0001)/10;
  const redlineRpm=fast?maxRpm:Math.min(maxRpm-200,p.cylinders===4?9500:p.cylinders===6?10300:10500);
  const t=targets(p,redlineRpm,boostTarget);
  return {boostTarget,afr:Math.round((t.afr-(fast?0:.12))*10)/10,advanceDeg:Math.round(t.spark-(fast?0:2)),redlineRpm};
 }
 return {race:make(false),quali:make(true)};
}
export function thermalLoad(p:EngineProfile,rpm:number,bar:number){
 const load=p.aspiration==='turbo'?.76+.12*bar:1;
 return clamp(rpm/p.hardwareRpm*load*(p.cylinders===4?1.04:1),.2,1.3);
}
export function feedback(c:EngineConfig,p:EngineProfile,specs:PartSpec[],peakPowerCv?:number,structure?:StructureConfig,handling?:HandlingProfile){
 const boost=Math.min(c.boostTarget,p.boostCap),t=targets(p,p.redlineRpm,boost);
 const piston=specs.find(s=>s.slot==='pistons');
 const warnings:string[]=[];
 if(piston?.boostMax&&boost>piston.boostMax+.001)warnings.push('Pressão acima da tolerância dos pistões.');
 if(c.afr>t.afr+.45)warnings.push('Mistura pobre sob carga. Reduza o AFR.');
 if(c.afr<t.afr-.65)warnings.push('Mistura rica. A combustão perde eficiência.');
 if(c.advanceDeg>t.spark+1.5)warnings.push('Avanço excessivo. Risco de detonação.');
 if(c.advanceDeg<t.spark-4)warnings.push('Ignição atrasada. Menos torque e escape mais quente.');
 if(peakPowerCv){
  const weakest=[...specs,...STRUCTURE_SLOTS.map(s=>getPartById(structure?.parts[s]?.specId ?? '')).filter((s):s is PartSpec=>!!s)]
   .filter(s=>powerOverstress(peakPowerCv,s)>0)
   .sort((a,b)=>(a.powerLimitCv??0)-(b.powerLimitCv??0))[0];
  if(weakest)warnings.push(`Motor de ${Math.round(peakPowerCv)} cv excede ${weakest.name} (limite ${weakest.powerLimitCv} cv): desgaste acelerado.`);
  const slip=wheelspin(peakPowerCv,tractionCapacity(structure,handling));
  if(slip>0)warnings.push(`Potência ${Math.round(slip*100)}% acima da aderência da estrutura: patinação e perda de tempo em pista.`);
 }
 return warnings.join(' ')||'Acerto dentro da faixa estimada. Confira a resistência sob carga.';
}
