import {expect,it} from 'vitest';
import {pistonPose} from '@/screens/Dyno/animateBench';

it('mantém o comprimento da biela e o curso do pistão em todo o ciclo',()=>{
  for(let degree=0;degree<=720;degree++){
    const {x,y,pin}=pistonPose(degree*Math.PI/180);
    expect(Math.hypot(pin-x,y)).toBeCloseTo(16);
    expect(pin).toBeGreaterThanOrEqual(10);
    expect(pin).toBeLessThanOrEqual(22);
  }
  expect(pistonPose(0).pin).toBe(22);
  expect(pistonPose(Math.PI).pin).toBe(10);
});
