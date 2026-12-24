import {expect,it} from 'vitest';
import {pitWindow} from '@/game/sim/timing';
import {serviceProgress} from '@/screens/Race/pitCamera';

it('abre a câmera só durante o serviço, excluindo a fila e o trânsito',()=>{
  const lap={time:190,lapTime:110,pit:24,queue:6,stops:1,tyre:'duro'};
  const stall=.87;
  const {arrive,release}=pitWindow(lap,stall);
  const start=arrive+lap.queue;
  expect(serviceProgress(lap,stall,arrive)).toBeNull();
  expect(serviceProgress(lap,stall,start)).toBe(0);
  expect(serviceProgress(lap,stall,(start+release)/2)).toBeCloseTo(.5);
  expect(serviceProgress(lap,stall,release)).toBeNull();
});
