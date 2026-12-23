// Run with npx vite-node balance.mjs. Each GP starts with serviced cars.
// This isolates vehicle performance from career finances and accumulated damage.
import {createDefaultSave} from './src/game/state/save';
import {createPartInstance,getEffectiveInstalledSpecs} from './src/game/state/engine';
import {projects} from './src/game/data/development';
import {TRACKS} from './src/game/data/tracks';
import {getEngineProfile} from './src/game/sim/engineProfile';
import {trims} from './src/game/sim/calibration';
import {simulateTeam,plan} from './src/game/sim/teamRace';

function benchmark(seed,year,level){
 const s=createDefaultSave(seed);
 s.season.year=year;
 s.identity.drivers=[...s.roster].sort((a,b)=>b.skill-a.skill).slice(0,2).map(d=>d.name);
 const top=level==='top'||level==='max'||level==='boost';
 if(level!=='stock'){
  for(const p of projects)if(top||['fluxo','turbo','pistao','injecao','liga','escape','crew','suspensao','direcao','cool'].includes(p.id))
    s.research[p.id]={status:'done',progress:100};
  for(const [slot,id] of Object.entries(top?
   {chassis:'chassis-honeycomb',brakes:'brakes-vent',suspension:'susp-active',aero:'aero-active'}:
   {chassis:'chassis-aluminium',brakes:'brakes-carbon',suspension:'susp-torsion',aero:'aero-downforce'}))
    s.structure.parts[slot]=createPartInstance(id);
  for(const e of [s.engine,s.secondEngine]){
   for(const [slot,id] of Object.entries({
    head:'head-v6t-race',pistons:top?'pistons-race':'pistons-forged',crankshaft:top?'crank-light':'crank-billet',
    intake:'intake-race-t',turbo:top?'turbo-quali':'turbo-twin',exhaust:'exhaust-race',
    ecu:'ecu-race',radiator:'radiator-race',oilPump:top?'oil-dry':'oil-race',gearbox:'gearbox-6'}))
      e.parts[slot]=createPartInstance(id);
   const specs=getEffectiveInstalledSpecs(e,s.research);
   const profile=getEngineProfile(e,specs);
   Object.assign(e,trims(profile,specs).quali);
   if(level==='boost')e.boostTarget=3.8;
   if(level==='max')e.boostTarget=profile.boostCap;
  }
 }
 return TRACKS.map(({laps},i)=>{
   s.season.round=i+1;
   const a=plan('macio');
   a.pace[1]='atacar';
   a.stops[Math.round(laps*(laps>55?.28:.38))]='médio';
   if(laps>55)a.stops[Math.round(laps*.72)]='macio';
   const r=simulateTeam(s,a,plan('duro'));
   return {cv:Math.round(r.configs[0].power),ai:Math.round(Math.max(...r.configs.slice(2).map(c=>c.power))),
    gap:r.cars[0].qualifyingTime-Math.min(...r.runners.slice(2).map(c=>c.qualifyingTime)),
    pos:r.cars[0].position};
 });
}
for(const [year,level] of [[1985,'stock'],[1985,'mid'],[1986,'top'],[1988,'top'],[1988,'boost'],[1988,'max']]){
 const rows=[1,7,42].flatMap(seed=>benchmark(seed,year,level));
 const finishers=rows.filter(r=>r.pos>0);
 const avg=(k,list=rows)=>list.length?(list.reduce((v,r)=>v+r[k],0)/list.length).toFixed(2):'-';
 console.log(year,level,'cv',rows[0].cv,'rivais',rows[0].ai,rows[11].ai,'vitórias',rows.filter(r=>r.pos===1).length,'/',rows.length,'abandonos',rows.length-finishers.length,'posição',avg('pos',finishers),'diferença (s)',avg('gap'),'P por GP (seed 1)',rows.slice(0,12).map(r=>r.pos).join(' '));
}
