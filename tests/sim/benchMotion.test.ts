import {expect,it} from 'vitest';
import {benchMotion} from '@/screens/Dyno/animateBench';

it('acelera a animação e acende o painel à medida que o giro aumenta',()=>{
  const slow=benchMotion(2000,10000,0,false);
  const fast=benchMotion(10000,10000,2,false);
  expect(slow.running).toBe(true);
  expect(fast.lights).toBe(12);
  expect(slow.lights).toBeLessThan(fast.lights);
  expect(fast.shake).toBeLessThan(slow.shake);
  expect(fast.belt).toBeLessThan(slow.belt);
  expect(fast.turbine).toBeLessThan(slow.turbine);
});

it('desliga o movimento em repouso ou em pausa e preserva a leitura de RPM',()=>{
  expect(benchMotion(0,10000,0,false)).toMatchObject({running:false,lights:0});
  expect(benchMotion(5000,10000,1,true)).toMatchObject({running:false,lights:6});
});
