// Reproducible two-car career using the same actions, costs and calendar as the UI.
import {useAppStore} from './src/game/state/store';
import {contract} from './src/game/state/drivers';
import {getPartById} from './src/game/data/parts';
import {project,unlock,raceDay} from './src/game/data/development';
import {getEffectiveInstalledSpecs} from './src/game/state/engine';
import {getEngineProfile} from './src/game/sim/engineProfile';
import {trims} from './src/game/sim/calibration';
import {plan} from './src/game/sim/teamRace';
import {offers} from './src/game/sim/economy';
import {getTrackById} from './src/game/data/tracks';

const game=useAppStore.getState;
const state=()=>game().save;
const parts=['turbo-single','intake-race-t','pistons-forged','head-v6t-race','ecu-race','radiator-race','turbo-twin','aero-downforce','susp-torsion','chassis-aluminium','brakes-carbon'];
function run(seed,mode){
  game().newGame(seed);
  const start=state();
  const drivers=start.roster.filter(d=>!d.fee);
  useAppStore.setState({save:contract(contract(start,0,drivers[0].name),1,drivers[1].name)});
  const queue=new Set();
  function add(id){
    if(!id||queue.has(id))return;
    project(id).needs.forEach(add);
    queue.add(id);
  }
  const developing=mode==='evolução'||mode==='aderência';
  if(mode==='aderência'){
    ['suspensao','direcao','diferencial','simulador','treinoPista','turbo','port','pistao','valves','ecu','rad','twin','downforce','monocoque','freiosCarbono','fuelMap','crew','rubber','diferencialAtivo','fundoPlano','pitCrew2','ignicaoDigital','combustao','venturis','engenharia','cool','suspAtiva','boost'].forEach(add);
  }else if(developing){
    parts.forEach(id=>add(unlock[id]));
    ['direcao','diferencial','simulador','treinoPista','fuelMap','crew','telemetria'].forEach(add);
  }
  const installed=new Set();
  const rows=[];
  for(let year=0;year<3;year++){
    const opening=state().team.cash;
    for(let round=1;round<=12;round++){
      if(!state().team.sponsor&&mode!=='sem contrato')game().signSponsor(offers(state().season)[0].name);
      while(state().day<raceDay(round)){
        for(const id of queue){
          if(state().team.cash-project(id).cost<80000)break;
          if(!game().startResearch(id).ok)break;
          queue.delete(id);
        }
        game().advanceDays(1);
      }
      if(developing)for(const id of (mode==='aderência'?[...parts,'aero-diffuser','chassis-carbon','susp-active','turbo-quali']:parts)){
        const spec=getPartById(id);
        if(installed.has(id)||state().team.cash-spec.cost<80000||!game().buyPart(id).ok)continue;
        game().installInventoryPart(spec.slot,state().inventory.length-1);
        installed.add(id);
        while(state().inventory.length&&game().sellInventoryPart(0,state().inventory[0])){}
      }
      const {engine,research}=state();
      const specs=getEffectiveInstalledSpecs(engine,research);
      game().setTuning(trims(getEngineProfile(engine,specs),specs).quali);
      for(const car of ['engine','secondEngine']){
        const worn=[...Object.values(state()[car].parts),...Object.values(state().structure.parts)];
        if(worn.some(p=>p.damage>=(mode==='revisão por GP'?.00001:.23)))game().resetEngineWear(car);
        if(Object.values(state()[car].parts).some(p=>p.damage>=1-p.hiddenTolerance))return rows;
      }
      const {laps}=getTrackById(state().season.calendar[round-1].trackId);
      const strategies=[0,1].map(i=>{
        const a=plan('macio');
        a.pace[1]='atacar';
        a.stops[Math.round(laps*(laps>55?.28:.38))+i]='médio';
        if(laps>55)a.stops[Math.round(laps*.72)+i]='macio';
        return a;
      });
      game().setSession({lap:laps,strategy:strategies[0],second:strategies[1]});
      if(!game().recordRaceResult().ok)throw Error('GP inválido');
      const {season,team}=state();
      const h=season.history.at(-1);
      if(team.cash!==opening+season.history.reduce((v,r)=>v+r.income-r.expense,0))throw Error('Saldo divergente');
      rows.push({cash:team.cash,pos:h.position,points:h.points,fail:h.pair.filter(c=>c.failed).length});
      if(team.cash<0)return rows;
    }
    game().nextSeason();
  }
  return rows;
}
for(const mode of ['sem contrato','original','revisão por GP','evolução','aderência']){
  const runs=[1,7,42].map(seed=>run(seed,mode));
  for(let i=0;i<3;i++){
    const years=runs.map(rows=>rows.slice(i*12,i*12+12));
    const all=years.flat();
    if(!all.length)continue;
    console.log(mode,1985+i,'GPs',all.length,'vitórias',all.filter(r=>r.pos===1).length,
      'DNFs',all.reduce((v,r)=>v+r.fail,0),'caixa final',years.map(y=>y.at(-1)?.cash),
      'melhor carro (seed 1)',years[0].map(r=>r.pos).join(' '));
  }
}
