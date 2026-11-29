import test from 'node:test';
import assert from 'node:assert/strict';
import { GameRound, GAME_TOTAL, SPAWN_INTERVAL, SHOT_COOLDOWN } from '../js/game-model.js';

test('Los núcleos entran de forma gradual y la pausa detiene la oleada',()=>{
  const game=new GameRound();
  assert.equal(game.nextSpawn(),0);assert.equal(game.nextSpawn(),null);
  game.advance(SPAWN_INTERVAL-.01);assert.equal(game.nextSpawn(),null);
  game.paused=true;game.advance(20);assert.equal(game.nextSpawn(),null);
  game.paused=false;game.advance(.02);assert.equal(game.nextSpawn(),1);
});
test('Los disparos respetan recarga y pausa, y los impactos no se duplican',()=>{
  const game=new GameRound();game.nextSpawn();
  assert.equal(game.fire(),true);assert.equal(game.fire(),false);
  game.advance(SHOT_COOLDOWN+.01);assert.equal(game.fire(),true);
  game.paused=true;game.advance(10);assert.equal(game.fire(),false);game.paused=false;
  assert.equal(game.resolve(0,true),true);assert.equal(game.resolve(0,true),false);
  assert.equal(game.snapshot.hits,1);assert.equal(game.snapshot.score,100);assert.equal(game.snapshot.shots,2);
});
test('La misión termina tras diez objetivos y reiniciar borra todo el progreso',()=>{
  const game=new GameRound();
  for(let i=0;i<GAME_TOTAL;i++){
    game.advance(SPAWN_INTERVAL);assert.equal(game.nextSpawn(),i);
    game.fire();game.resolve(i,i%2===0);
  }
  assert.equal(game.phase,'complete');assert.equal(game.nextSpawn(),null);assert.equal(game.fire(),false);
  assert.equal(game.snapshot.hits,5);assert.equal(game.snapshot.escaped,5);assert.equal(game.snapshot.accuracy,50);
  game.reset();assert.equal(game.snapshot.score,0);assert.equal(game.snapshot.shots,0);assert.equal(game.nextSpawn(),0);
});
test('La cadena suma fisiones sin atribuir impactos indirectos a la precisión',()=>{
  const game=new GameRound();
  game.nextSpawn();game.advance(SPAWN_INTERVAL);game.nextSpawn();game.fire();
  game.resolve(0,true);game.resolve(1,true,true);
  assert.equal(game.snapshot.score,175);assert.equal(game.snapshot.hits,2);assert.equal(game.snapshot.accuracy,100);
});
test('Los tiempos e identificadores inválidos no afectan al juego',()=>{
  const game=new GameRound();game.nextSpawn();
  for(const dt of [-1,NaN,Infinity])assert.throws(()=>game.advance(dt));
  for(const id of [-1,2,.5,NaN])assert.equal(game.resolve(id,true),false);
  assert.equal(game.snapshot.hits,0);assert.equal(game.snapshot.escaped,0);
});
