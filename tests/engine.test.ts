import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FREQUENCIES_HZ, TRIALS_PER_BLOCK, answer, createEngine, type EngineState } from '../src/test/engine.ts';
import { ageNormHz, formatKHz, tierFor } from '../src/test/norms.ts';

const right = (s: EngineState) => answer(s, s.target);
const wrong = (s: EngineState) => answer(s, s.target === 'A' ? 'B' : 'A');
const passBlock = (s: EngineState) => {
  for (let i = 0; i < TRIALS_PER_BLOCK; i++) s = right(s);
  return s;
};

test('3 correct answers pass a frequency and move up', () => {
  const s = passBlock(createEngine());
  assert.equal(s.passedHz, FREQUENCIES_HZ[0]);
  assert.equal(s.freqIndex, 1);
  assert.equal(s.done, false);
});

test('a wrong answer triggers one retry, a second wrong answer ends the test', () => {
  let s = passBlock(createEngine());
  s = right(s);
  s = wrong(s);
  assert.equal(s.retryUsed, true);
  assert.equal(s.correctInBlock, 0);
  assert.equal(s.done, false);
  s = wrong(s);
  assert.equal(s.done, true);
  assert.equal(s.passedHz, FREQUENCIES_HZ[0]);
});

test('retry can still pass, and resets for the next frequency', () => {
  let s = wrong(createEngine());
  s = passBlock(s);
  assert.equal(s.passedHz, FREQUENCIES_HZ[0]);
  assert.equal(s.retryUsed, false);
});

test('failing the first frequency gives a null result', () => {
  const s = wrong(wrong(createEngine()));
  assert.equal(s.done, true);
  assert.equal(s.passedHz, null);
});

test('passing every frequency reaches the ceiling', () => {
  let s = createEngine();
  for (let i = 0; i < FREQUENCIES_HZ.length; i++) s = passBlock(s);
  assert.equal(s.done, true);
  assert.equal(s.ceilingReached, true);
  assert.equal(s.passedHz, 22000);
  assert.equal(answer(s, 'A'), s, 'no change after done');
});

test('a pure guesser rarely gets far (simulation)', () => {
  let total = 0;
  const runs = 2000;
  for (let r = 0; r < runs; r++) {
    let s = createEngine();
    while (!s.done) s = answer(s, Math.random() < 0.5 ? 'A' : 'B');
    total += s.passedHz == null ? 0 : FREQUENCIES_HZ.indexOf(s.passedHz) + 1;
  }
  assert.ok(total / runs < 0.6, `mean levels for a guesser: ${total / runs}`);
});

test('norms and tiers', () => {
  assert.equal(ageNormHz(15), 17500);
  assert.equal(ageNormHz(25), 16500);
  assert.equal(ageNormHz(70), 10000);
  assert.equal(tierFor(20500).id, 'golden');
  assert.equal(tierFor(19000).id, 'exceptional');
  assert.equal(tierFor(17500).id, 'sharp');
  assert.equal(tierFor(15000).id, 'typical');
  assert.equal(tierFor(null).id, 'below');
  assert.equal(formatKHz(17500), '17.5 kHz');
  assert.equal(formatKHz(18000), '18 kHz');
});
