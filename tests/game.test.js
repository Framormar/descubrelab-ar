import test from 'node:test';
import assert from 'node:assert/strict';
import {GameRound,TARGET_TYPES,MAX_ACTIVE_TARGETS,SHOT_COOLDOWN,segmentSphereHit,relativeBearing} from '../js/game-model.js';

test('Los objetivos posteriores al primero abarcan los 360 grados',()=>{
  const values=[.5,.25,.5,.1,.75,.5,.9,.5,.5];
  const game=new GameRound({random:()=>values.shift()??.5});
  assert.equal(game.nextSpawn().angle,0);
  game.advance(3);const right=game.nextSpawn();assert.equal(right.kind,'large');assert.equal(right.angle,Math.PI/2);
  game.advance(3);const left=game.nextSpawn();assert.equal(left.kind,'fast');assert.equal(left.angle,Math.PI*1.5);
  game.advance(3);const behind=game.nextSpawn();assert.equal(behind.angle,Math.PI);
});
test('La pausa detiene las oleadas y los disparos respetan su recarga',()=>{
  const game=new GameRound();game.nextSpawn();assert.equal(game.nextSpawn(),null);
  assert.equal(game.fire(),true);assert.equal(game.fire(),false);
  game.advance(SHOT_COOLDOWN+.01);assert.equal(game.fire(),true);
  game.paused=true;const time=game.elapsed;game.advance(100);
  assert.equal(game.elapsed,time);assert.equal(game.nextSpawn(),null);assert.equal(game.fire(),false);
});
test('Solo termina al tercer impacto, con puntuación y precisión conservadas',()=>{
  const game=new GameRound({random:()=>.8});
  const first=game.nextSpawn();game.fire();game.resolve(first.id,true);
  for(let i=0;i<3;i++){game.advance(3);const target=game.nextSpawn();assert.ok(target);game.resolve(target.id,false);assert.equal(game.snapshot.lives,2-i);}
  assert.equal(game.phase,'complete');assert.equal(game.snapshot.score,100);assert.equal(game.snapshot.accuracy,100);
  assert.equal(game.nextSpawn(),null);assert.equal(game.fire(),false);
  const time=game.snapshot.elapsed;game.advance(2);assert.equal(game.snapshot.elapsed,time);
  game.reset();assert.equal(game.snapshot.lives,3);assert.equal(game.snapshot.score,0);
});
test('La partida permite miles de objetivos sin límite final ni historial creciente',()=>{
  const game=new GameRound({random:()=>.5});
  for(let i=0;i<2000;i++){game.advance(3);const target=game.nextSpawn();assert.ok(target);assert.equal(game.resolve(target.id,true),true);assert.equal(game.resolve(target.id,true),false);}
  assert.equal(game.phase,'playing');assert.equal(game.spawned,2000);assert.equal(game.active.size,0);assert.equal(game.snapshot.lives,3);
});
test('Se limita la carga simultánea y los pequeños llegan antes que los grandes',()=>{
  const game=new GameRound();for(let i=0;i<30;i++){game.advance(3);game.nextSpawn();}
  assert.equal(game.active.size,MAX_ACTIVE_TARGETS);
  assert.ok(TARGET_TYPES.fast.approach<TARGET_TYPES.normal.approach);
  assert.ok(TARGET_TYPES.large.approach>TARGET_TYPES.normal.approach);
  assert.ok(TARGET_TYPES.large.scale>TARGET_TYPES.fast.scale);
});
test('Las cadenas puntúan sin falsear la precisión de disparos directos',()=>{
  const game=new GameRound({random:()=>.5});const first=game.nextSpawn();game.fire();game.resolve(first.id,true);
  game.advance(3);const large=game.nextSpawn();game.fire();game.resolve(large.id,true,true);
  assert.equal(game.snapshot.score,400);assert.equal(game.snapshot.hits,2);assert.equal(game.snapshot.accuracy,50);
});
test('Un neutrón detecta un núcleo detrás y no atraviesa objetivos pequeños entre fotogramas',()=>{
  const origin={x:0,y:0,z:-4},end={x:0,y:0,z:-12};
  assert.equal(segmentSphereHit(origin,end,{x:0,y:0,z:-8},1),.375);
  assert.ok(segmentSphereHit(origin,end,{x:0,y:0,z:-8},.1)!==null);
  assert.equal(segmentSphereHit(origin,end,{x:3,y:0,z:-8},.5),null);
  assert.equal(segmentSphereHit(origin,origin,{x:0,y:0,z:-8},.5),null);
});
test('El radar expresa izquierda, derecha y detrás al girar la cámara',()=>{
  const forward={x:0,z:-1};assert.equal(relativeBearing({x:1,z:0},forward),Math.PI/2);
  assert.equal(relativeBearing({x:-1,z:0},forward),-Math.PI/2);
  assert.equal(relativeBearing({x:0,z:1},forward),Math.PI);
  assert.equal(relativeBearing({x:0,z:1},{x:0,z:1}),0);
});
test('Entradas inválidas no quitan vidas ni alteran puntuación',()=>{
  const game=new GameRound();game.nextSpawn();
  for(const time of [-1,NaN,Infinity])assert.throws(()=>game.advance(time));
  for(const id of [-1,2,.5,NaN])assert.equal(game.resolve(id,false),false);
  assert.equal(game.snapshot.lives,3);assert.equal(game.snapshot.score,0);
});
