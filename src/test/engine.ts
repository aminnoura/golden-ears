/**
 * Ascending two-alternative forced-choice (2AFC) frequency sweep.
 *
 * At each frequency the listener gets TRIALS_PER_BLOCK trials and must answer
 * every one correctly (chance of a lucky pass: 0.5^3 = 12.5%). A wrong answer
 * ends the block; each frequency allows one retry block. Failing the retry
 * ends the test. The result is the highest frequency passed.
 */
import type { Interval } from '../audio/wav';

export const FREQUENCIES_HZ = [
  8000, 10000, 12000, 14000, 15000, 16000, 17000, 17500, 18000, 18500, 19000, 19500, 20000,
  20500, 21000, 22000,
];
export const TRIALS_PER_BLOCK = 3;

export type TrialRecord = { freqHz: number; target: Interval; answer: Interval; correct: boolean };

export type EngineState = {
  freqIndex: number;
  correctInBlock: number;
  retryUsed: boolean;
  passedHz: number | null;
  done: boolean;
  /** True when every frequency was passed (the result may be a hardware artifact). */
  ceilingReached: boolean;
  target: Interval;
  trials: TrialRecord[];
};

export type Rng = () => number;

export function randomInterval(rng: Rng = Math.random): Interval {
  return rng() < 0.5 ? 'A' : 'B';
}

export function createEngine(rng: Rng = Math.random): EngineState {
  return {
    freqIndex: 0,
    correctInBlock: 0,
    retryUsed: false,
    passedHz: null,
    done: false,
    ceilingReached: false,
    target: randomInterval(rng),
    trials: [],
  };
}

export function currentFrequency(s: EngineState): number {
  return FREQUENCIES_HZ[s.freqIndex];
}

export function answer(s: EngineState, choice: Interval, rng: Rng = Math.random): EngineState {
  if (s.done) return s;
  const freqHz = currentFrequency(s);
  const correct = choice === s.target;
  const trials = [...s.trials, { freqHz, target: s.target, answer: choice, correct }];
  const next = { ...s, trials, target: randomInterval(rng) };

  if (!correct) {
    if (s.retryUsed) return { ...next, done: true };
    return { ...next, correctInBlock: 0, retryUsed: true };
  }

  const correctInBlock = s.correctInBlock + 1;
  if (correctInBlock < TRIALS_PER_BLOCK) return { ...next, correctInBlock };

  // Block passed.
  const freqIndex = s.freqIndex + 1;
  if (freqIndex >= FREQUENCIES_HZ.length) {
    return { ...next, correctInBlock, passedHz: freqHz, done: true, ceilingReached: true };
  }
  return { ...next, freqIndex, correctInBlock: 0, retryUsed: false, passedHz: freqHz };
}

/** 0..1 progress through the frequency ladder. */
export function progress(s: EngineState): number {
  if (s.done) return 1;
  return s.freqIndex / FREQUENCIES_HZ.length;
}
