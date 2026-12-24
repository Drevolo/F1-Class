import {expect,it} from 'vitest';
import {benchMotion,crankPose} from '@/screens/Dyno/animateBench';

it('acelera a animação e acende o painel à medida que o giro aumenta',()=>{
  const slow=benchMotion(2000,10000,0,false);
  const fast=benchMotion(10000,10000,2,false);
  expect(slow.running).toBe(true);
  expect(fast.lights).toBe(12);
  expect(slow.lights).toBeLessThan(fast.lights);
  expect(fast.period).toBeLessThan(slow.period);
  expect(fast.turbine).toBeLessThan(slow.turbine);
});

it('desliga o movimento em repouso ou em pausa e preserva a leitura de RPM',()=>{
  expect(benchMotion(0,10000,0,false)).toMatchObject({running:false,lights:0});
  expect(benchMotion(5000,10000,1,true)).toMatchObject({running:false,lights:6});
});

it('mantém a biela conectada durante os quatro tempos',()=>{
  for(let i=0;i<=720;i++){
    const {x,y,wrist}=crankPose(i*Math.PI/180);
    expect(Math.hypot(x,y-wrist)).toBeCloseTo(74);
    expect(wrist).toBeGreaterThanOrEqual(-94);
    expect(wrist).toBeLessThanOrEqual(-54);
  }
  expect(crankPose(.3*Math.PI).ignition).toBeGreaterThan(0);
  expect(crankPose(2.3*Math.PI).ignition).toBe(0);
  expect(crankPose(1.5*Math.PI).exhaust).toBeCloseTo(1);
  expect(crankPose(2.5*Math.PI).intake).toBeCloseTo(1);
});
