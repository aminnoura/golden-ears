import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { makeToneWav, makeTrialWav, type Interval } from './wav';

/**
 * Test tones play at -9 dBFS, about 11 dB above the calibration reference.
 * High frequencies need some extra level because hearing thresholds rise
 * steeply above ~14 kHz. Going louder makes phones and earbuds distort,
 * producing audible by-products that would give the answer away.
 */
export const TEST_AMPLITUDE = 0.35;
export const REFERENCE_AMPLITUDE = 0.1;
export const REFERENCE_HZ = 1000;

const dir = new Directory(Paths.cache, 'tones-v2');

function ensureFile(name: string, make: () => Uint8Array): string {
  if (!dir.exists) dir.create({ idempotent: true });
  const file = new File(dir, name);
  if (!file.exists) file.writeSync(make());
  return file.uri;
}

export function trialUri(freqHz: number, target: Interval): string {
  return ensureFile(`trial_${freqHz}_${target}.wav`, () => makeTrialWav(freqHz, target, TEST_AMPLITUDE));
}

/** Renders both trial files for a frequency ahead of time (they share one masker). */
export function prepareFrequency(freqHz: number): void {
  trialUri(freqHz, 'A');
  trialUri(freqHz, 'B');
}

export function referenceUri(): string {
  return ensureFile(`ref_${REFERENCE_HZ}.wav`, () => makeToneWav(REFERENCE_HZ, 2, REFERENCE_AMPLITUDE));
}

let modeSet = false;
export async function prepareAudio(): Promise<void> {
  if (modeSet) return;
  // Play even when the iPhone's silent switch is on.
  await setAudioModeAsync({ playsInSilentMode: true });
  modeSet = true;
}

/** Thin wrapper so screens don't deal with player lifecycle details. */
export class TonePlayer {
  private player: AudioPlayer = createAudioPlayer(null, { updateInterval: 50 });

  play(uri: string): void {
    this.player.replace({ uri });
    this.player.seekTo(0);
    this.player.play();
  }

  stop(): void {
    this.player.pause();
  }

  get currentTime(): number {
    return this.player.currentTime;
  }

  get playing(): boolean {
    return this.player.playing;
  }

  release(): void {
    this.player.remove();
  }
}
