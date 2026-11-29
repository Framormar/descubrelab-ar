import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { Sequence, IMPACTS, PARENTS } from '../js/model.js';
import { questions, gradeAnswers } from '../js/education.js';

test('La fisión individual requiere lanzamiento y acaba exactamente una vez', () => {
  const sequence = new Sequence();
  sequence.advance(100);
  assert.equal(sequence.snapshot.count, 0);
  assert.equal(sequence.elapsed, 0);
  assert.equal(sequence.launch(), true);
  assert.equal(sequence.launch(), false);
  sequence.advance(1.24);
  assert.equal(sequence.snapshot.count, 0);
  sequence.advance(.02);
  assert.equal(sequence.snapshot.count, 1);
  sequence.advance(100);
  assert.equal(sequence.phase, 'complete');
  assert.equal(sequence.elapsed, sequence.duration);
  assert.equal(sequence.snapshot.progress, 1);
  assert.equal(sequence.snapshot.count, 1);
});
test('La cadena es un guion acotado de 1, 3 y 7 núcleos', () => {
  const sequence = new Sequence('chain'); sequence.launch();
  sequence.advance(1.3); assert.equal(sequence.snapshot.count, 1);
  sequence.advance(2.5); assert.equal(sequence.snapshot.count, 3);
  sequence.advance(2.5); assert.equal(sequence.snapshot.count, 7);
  sequence.advance(1000); assert.equal(sequence.snapshot.count, 7);
  assert.equal(sequence.phase, 'complete');
  for (let i = 1; i < PARENTS.length; i++) assert.ok(IMPACTS[i] > IMPACTS[PARENTS[i]]);
});
test('Pausa, recuperación y reinicio no arrastran tiempo ni contador', () => {
  const sequence = new Sequence('chain'); sequence.launch(); sequence.advance(1.5);
  sequence.paused = true; sequence.advance(400);
  assert.equal(sequence.elapsed, 1.5); assert.equal(sequence.snapshot.count, 1);
  sequence.paused = false; sequence.advance(3);
  assert.equal(sequence.snapshot.count, 3);
  sequence.reset('single');
  assert.equal(sequence.elapsed, 0); assert.equal(sequence.snapshot.count, 0);
  assert.equal(sequence.phase, 'ready'); assert.equal(sequence.paused, false);
});
test('Entradas inválidas no alteran la secuencia', () => {
  const sequence = new Sequence();
  for (const dt of [NaN, Infinity, -1]) assert.throws(() => sequence.advance(dt));
  assert.throws(() => sequence.reset('unknown'));
  assert.equal(sequence.mode, 'single');
});
test('Las seis respuestas puntúan y disponen de explicaciones', () => {
  assert.equal(questions.length, 6);
  assert.equal(gradeAnswers(questions.map(q => q.answer)), 6);
  assert.equal(gradeAnswers(questions.map(q => (q.answer + 1) % 3)), 0);
  assert.equal(gradeAnswers([]), 0);
  assert.ok(questions.every(q => q.options.length === 3 && q.explanation.length > 80));
});
test('El QR se decodifica y apunta a la URL pública exacta', async () => {
  const png = PNG.sync.read(await readFile('assets/images/qr-actividad.png'));
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  assert.equal(decoded?.data, 'https://framormar.github.io/descubrelab-ar/');
});
