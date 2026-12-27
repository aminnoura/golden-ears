import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FADE_S, INTERVAL_A_START, INTERVAL_B_START, INTERVAL_S, SAMPLE_RATE, TRIAL_DURATION_S,
  encodeWav, envelope, intervalAt, makeTrialWav, trialSamples,
} from '../src/audio/wav.ts';

test('WAV header is 48 kHz, 16-bit, mono PCM', () => {
  const bytes = makeTrialWav(18000, 'A', 0.7);
  const v = new DataView(bytes.buffer);
  const tag = (o: number) => String.fromCharCode(...bytes.slice(o, o + 4));
  assert.equal(tag(0), 'RIFF');
  assert.equal(tag(8), 'WAVE');
  assert.equal(v.getUint16(20, true), 1);
  assert.equal(v.getUint16(22, true), 1);
  assert.equal(v.getUint32(24, true), SAMPLE_RATE);
  assert.equal(v.getUint16(34, true), 16);
  const n = Math.round(TRIAL_DURATION_S * SAMPLE_RATE);
  assert.equal(v.getUint32(40, true), n * 2);
  assert.equal(bytes.length, 44 + n * 2);
});

test('envelope starts and ends at zero and is 1 in the middle', () => {
  const n = 48000, f = Math.round(FADE_S * SAMPLE_RATE);
  assert.equal(envelope(0, n, f), 0);
  assert.equal(envelope(n - 1, n, f), 0);
  assert.equal(envelope(n / 2, n, f), 1);
});

const range = (startS: number, lenS = INTERVAL_S) => {
  const a = Math.round(startS * SAMPLE_RATE);
  return [a, a + Math.round(lenS * SAMPLE_RATE)] as const;
};
const rms = (s: Float32Array, startS: number) => {
  const [a, b] = range(startS);
  let sum = 0;
  for (let i = a; i < b; i++) sum += s[i] * s[i];
  return Math.sqrt(sum / (b - a));
};
/** Magnitude of the DFT bin at `hz` over one interval. */
const tone = (s: Float32Array, startS: number, hz: number) => {
  const [a, b] = range(startS);
  const w = (2 * Math.PI * hz) / SAMPLE_RATE;
  let re = 0, im = 0;
  for (let i = a; i < b; i++) { re += s[i] * Math.cos(w * i); im -= s[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
};

test('A and B files carry identical masking noise and differ only by the tone', () => {
  const a = trialSamples(17000, 'A', 0.35);
  const b = trialSamples(17000, 'B', 0.35);
  assert.equal(a.length, b.length);
  const d = a.map((x, i) => x - b[i]);
  // Outside the two intervals the files are sample-identical.
  const [, aEnd] = range(INTERVAL_A_START);
  const [bStart] = range(INTERVAL_B_START);
  for (let i = aEnd; i < bStart; i++) assert.equal(d[i], 0);
  // The difference is just the tone, with equal energy in either position.
  assert.ok(rms(d, INTERVAL_A_START) > 0.2);
  assert.ok(Math.abs(rms(d, INTERVAL_A_START) - rms(d, INTERVAL_B_START)) < 1e-4);
});

test('target interval has the tone; the other has only soft noise', () => {
  for (const f of [8000, 18000, 22000]) {
    const a = trialSamples(f, 'A', 0.35);
    const inTarget = tone(a, INTERVAL_A_START, f);
    const inOther = tone(a, INTERVAL_B_START, f);
    const db = 20 * Math.log10(inOther / inTarget);
    assert.ok(db < -80, `${f} Hz: non-target interval at ${db.toFixed(1)} dB`);
    // Masker is audible but well below the tone.
    const noiseRms = rms(a, INTERVAL_B_START);
    assert.ok(noiseRms > 0.01 && noiseRms < 0.03, `noise rms ${noiseRms}`);
  }
});

test('intervalAt maps playback time to the lit interval', () => {
  assert.equal(intervalAt(0.1), null);
  assert.equal(intervalAt(INTERVAL_A_START + 0.5), 'A');
  assert.equal(intervalAt(INTERVAL_A_START + INTERVAL_S + 0.1), null);
  assert.equal(intervalAt(INTERVAL_B_START + 0.5), 'B');
});

test('clipping is clamped', () => {
  const v = new DataView(encodeWav(new Float32Array([2, -2])).buffer);
  assert.equal(v.getInt16(44, true), 32767);
  assert.equal(v.getInt16(46, true), -32767);
});
