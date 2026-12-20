import {it,expect} from 'vitest';
import {adapt,models,createDefaultEngine,getInstalledSpecs} from '@/game/state/engine';
import {getDynoCurve,runEnduranceTest,getEngineProfile} from '@/game/sim';
import {trims} from '@/game/sim/calibration';
import {exhaust} from '@/screens/Dyno/audio';
import rules from '@/game/data/rules.json';
for(const block of models){
 it(block+' • corte, potência, resistência e pulsos',()=>{
  const base=adapt(createDefaultEngine(),block);
  const specs=getInstalledSpecs(base),p=getEngineProfile(base,specs);
  const wave=exhaust(p.cylinders,p.aspiration==='turbo');
  expect(wave.real.indexOf(Math.max(...wave.real))).toBe(p.cylinders);
  const maps=trims(p,specs);
  const [race,quali]=[maps.race,maps.quali].map(t=>{
   const e={...base,...t};
   const curve=getDynoCurve(e,specs,rules);
   const test=runEnduranceTest(e,specs,rules,5,100);
   const last=test.snapshots.at(-1)!;
   expect(last.tempC).toBeLessThan(165);
   if(t===maps.race)expect(test.completedLaps).toBe(100);
   expect(curve.points.at(-1)?.rpm).toBe(t.redlineRpm);
   const trunc=getDynoCurve({...e,redlineRpm:7500},specs,rules);
   expect(trunc.points).toEqual(curve.points.slice(0,trunc.points.length));
   return curve.peakPowerCv;
  });
  expect(quali).toBeGreaterThan(race);
 });
}
