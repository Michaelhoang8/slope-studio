import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUNT, credit, look, tidy, unpack } from './net.js';

const read = (name) => readFileSync(new URL(name, import.meta.url));
const results = JSON.parse(read('results.json')), raw = read('lessons.bin');
const whole = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const nets = results.stops.map((_, i) => unpack(whole.subarray(i * COUNT, (i + 1) * COUNT), results.scales[i]));
const pictures = read('exam.bin'), picture = (k) => Float32Array.from(pictures.subarray(k * 784, k * 784 + 784), (v) => v / 255);
const best = (list) => list.indexOf(Math.max(...list));

test('the page gives the same scores as the Python that did the learning', () => {
  results.check.forEach((scores, i) => look(nets.at(-1), picture(i * 12)).scores.forEach((s, d) => assert.ok(Math.abs(s - scores[d]) < 0.02, `${s} ${scores[d]}`)));
});

test('it says the same thing about every exam picture on the page', () => {
  results.exam.forEach(([, , said], k) => assert.equal(best(look(nets.at(-1), picture(k)).scores), said));
  assert.equal(results.exam.filter(([, right, said]) => right !== said).length, results.wrong);
  assert.equal(10000 - results.wrong, results.marks[results.best].at(-1));
});

test('credit is the real slope: nudge a dot and the score moves by that much', () => {
  const p = nets.at(-1), x = picture(results.wrong + 3), seen = look(p, x), digit = best(seen.scores), share = credit(p, x, seen, digit);
  let checked = 0;
  for (let i = 0; i < 784; i += 2) {
    if (x[i] < 0.2) continue;
    const near = Float32Array.from(x), h = 1e-3;
    near[i] += h;
    const slope = (look(p, near).scores[digit] - seen.scores[digit]) / h;
    assert.ok(Math.abs(slope * x[i] - share[i]) < 0.05, `${i}: ${slope * x[i]} ${share[i]}`);
    checked++;
  }
  assert.ok(checked > 10);
});

test('a drawing ends up 20 dots tall with its weight in the middle, wherever it was drawn', () => {
  const draw = (top, left, scale) => {
    const side = 280, ink = new Float32Array(side * side);
    for (let i = 0; i < 60 * scale; i++) for (let j = 0; j < 12 * scale; j++) ink[Math.floor(top + i) * side + Math.floor(left + j)] = 1;
    return tidy(ink, side);
  };
  const a = draw(20, 30, 1), b = draw(100, 200, 1), c = draw(40, 100, 3);
  assert.deepEqual([...a], [...b]);
  assert.ok(a.every((v, i) => Math.abs(v - c[i]) < 0.35));
  const rows = Array.from({ length: 28 }, (_, i) => a.subarray(i * 28, i * 28 + 28).some((v) => v > 0.5));
  assert.equal(rows.filter(Boolean).length, 20);
  assert.ok(tidy(new Float32Array(100), 10).every((v) => v === 0));
});

test('the committed page is current', async () => {
  const before = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  await import('./build.mjs');
  assert.equal(readFileSync(new URL('index.html', import.meta.url), 'utf8'), before);
});
