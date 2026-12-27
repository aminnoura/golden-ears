/**
 * Pure WAV synthesis (no React Native imports, so it can be unit-tested in Node).
 *
 * Each trial is rendered as ONE file that contains both listening intervals:
 *
 *   [lead silence][interval A][gap][interval B][tail silence]
 *
 * The tone lives in exactly one of the intervals. Because both orderings are
 * the same length and loaded the same way, there is no timing or loading cue
 * that could reveal which interval holds the tone.
 *
 * A soft low-pass masking noise runs through the whole trial, identical in
 * both orderings. Phones and earbuds distort very high tones, creating
 * audible lower-frequency by-products (aliased harmonics from DSP limiters,
 * intermodulation, ticks). Without a masker, people can "hear" a 22 kHz tone
 * through those by-products. The noise covers that lower range, so only the
 * real high-frequency tone can give away the answer.
 */

export const SAMPLE_RATE = 48000; // Nyquist = 24 kHz, enough for a 22 kHz tone
export const LEAD_S = 0.3;
export const INTERVAL_S = 1.0;
export const GAP_S = 0.5;
export const TAIL_S = 0.2;
/** Raised-cosine ramp. Abrupt onsets produce an audible broadband click. */
export const FADE_S = 0.2;

/** Masker low-pass cutoff as a fraction of the test frequency. */
export const MASK_CUTOFF_RATIO = 0.6;
/** Masker RMS level (about -34 dBFS): a soft background hiss. */
export const MASK_RMS = 0.02;
const MASK_FADE_S = 0.15;
const FIR_TAPS = 65;

export type Interval = 'A' | 'B';

export const INTERVAL_A_START = LEAD_S;
export const INTERVAL_B_START = LEAD_S + INTERVAL_S + GAP_S;
export const TRIAL_DURATION_S = LEAD_S + INTERVAL_S + GAP_S + INTERVAL_S + TAIL_S;

/** Gain envelope (0..1) for sample i of an n-sample tone burst. */
export function envelope(i: number, n: number, fadeSamples: number): number {
  if (i < 0 || i >= n) return 0;
  if (i < fadeSamples) return 0.5 * (1 - Math.cos((Math.PI * i) / fadeSamples));
  const fromEnd = n - 1 - i;
  if (fromEnd < fadeSamples) return 0.5 * (1 - Math.cos((Math.PI * fromEnd) / fadeSamples));
  return 1;
}

/** Writes a sine burst into `out` starting at `offset`. */
function writeTone(
  out: Float32Array,
  offset: number,
  n: number,
  freqHz: number,
  amplitude: number,
  sampleRate: number,
): void {
  const fade = Math.round(FADE_S * sampleRate);
  const w = (2 * Math.PI * freqHz) / sampleRate;
  for (let i = 0; i < n; i++) {
    out[offset + i] = amplitude * envelope(i, n, fade) * Math.sin(w * i);
  }
}

/** Encodes float samples (-1..1) as a 16-bit mono PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const dataBytes = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, 'RIFF');
  v.setUint32(4, 36 + dataBytes, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true); // fmt chunk size
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true); // byte rate
  v.setUint16(32, 2, true); // block align
  v.setUint16(34, 16, true); // bits per sample
  str(36, 'data');
  v.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return new Uint8Array(buf);
}

/** Small seeded PRNG so a frequency always gets the same noise in both files. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Blackman-windowed sinc low-pass FIR coefficients (unity DC gain). */
function lowpassFir(cutoffHz: number, sampleRate: number, taps = FIR_TAPS): Float32Array {
  const h = new Float32Array(taps);
  const m = (taps - 1) / 2;
  const fc = cutoffHz / sampleRate;
  let sum = 0;
  for (let i = 0; i < taps; i++) {
    const k = i - m;
    const sinc = k === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * k) / (Math.PI * k);
    const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / (taps - 1)) + 0.08 * Math.cos((4 * Math.PI * i) / (taps - 1));
    h[i] = sinc * w;
    sum += h[i];
  }
  for (let i = 0; i < taps; i++) h[i] /= sum;
  return h;
}

/**
 * Low-pass noise for the whole trial, faded in and out at the file edges.
 * Deterministic per frequency, so the A and B files carry identical noise.
 */
let maskCache: { key: string; samples: Float32Array } | null = null;

export function maskerSamples(freqHz: number, n: number, sampleRate = SAMPLE_RATE): Float32Array {
  const key = `${freqHz}/${n}/${sampleRate}`;
  if (maskCache?.key === key) return maskCache.samples;
  const samples = renderMasker(freqHz, n, sampleRate);
  maskCache = { key, samples };
  return samples;
}

function renderMasker(freqHz: number, n: number, sampleRate: number): Float32Array {
  const rand = mulberry32(freqHz);
  const h = lowpassFir(freqHz * MASK_CUTOFF_RATIO, sampleRate);
  const white = new Float32Array(n + h.length);
  for (let i = 0; i < white.length; i++) white[i] = rand() * 2 - 1;
  const out = new Float32Array(n);
  let sq = 0;
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < h.length; j++) acc += h[j] * white[i + j];
    out[i] = acc;
    sq += acc * acc;
  }
  const gain = MASK_RMS / Math.sqrt(sq / n);
  const fade = Math.round(MASK_FADE_S * sampleRate);
  for (let i = 0; i < n; i++) out[i] *= gain * envelope(i, n, fade);
  return out;
}

/** Float samples for one 2-interval trial with the tone in `target`. */
export function trialSamples(
  freqHz: number,
  target: Interval,
  amplitude: number,
  sampleRate = SAMPLE_RATE,
): Float32Array {
  const n = Math.round(TRIAL_DURATION_S * sampleRate);
  const out = new Float32Array(n);
  const start = target === 'A' ? INTERVAL_A_START : INTERVAL_B_START;
  writeTone(out, Math.round(start * sampleRate), Math.round(INTERVAL_S * sampleRate), freqHz, amplitude, sampleRate);
  const mask = maskerSamples(freqHz, n, sampleRate);
  for (let i = 0; i < n; i++) out[i] += mask[i];
  return out;
}

export function makeTrialWav(freqHz: number, target: Interval, amplitude: number): Uint8Array {
  return encodeWav(trialSamples(freqHz, target, amplitude));
}

/** A single continuous tone burst, used for the volume-calibration reference. */
export function makeToneWav(freqHz: number, durationS: number, amplitude: number): Uint8Array {
  const n = Math.round(durationS * SAMPLE_RATE);
  const out = new Float32Array(n);
  writeTone(out, 0, n, freqHz, amplitude, SAMPLE_RATE);
  return encodeWav(out);
}

/** Which interval (if any) is audible at playback time `t` seconds. */
export function intervalAt(t: number): Interval | null {
  if (t >= INTERVAL_A_START && t < INTERVAL_A_START + INTERVAL_S) return 'A';
  if (t >= INTERVAL_B_START && t < INTERVAL_B_START + INTERVAL_S) return 'B';
  return null;
}
