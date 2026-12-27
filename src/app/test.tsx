import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TonePlayer, prepareAudio, prepareFrequency, trialUri } from '../audio/tone';
import { TRIAL_DURATION_S, intervalAt, type Interval } from '../audio/wav';
import {
  FREQUENCIES_HZ,
  TRIALS_PER_BLOCK,
  answer,
  createEngine,
  currentFrequency,
  progress,
  type EngineState,
} from '../test/engine';
import { formatKHz } from '../test/norms';
import { loadAge, saveResult } from '../storage/results';
import { Button, Screen, colors, styles } from '../ui/kit';

type Phase = 'playing' | 'answer' | 'finishing';

export default function Test() {
  const player = useRef<TonePlayer | null>(null);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);
  const [engine, setEngine] = useState<EngineState>(() => createEngine());
  const [phase, setPhase] = useState<Phase>('playing');
  const [lit, setLit] = useState<Interval | null>(null);

  const stopPolling = () => {
    if (poll.current) clearInterval(poll.current);
    poll.current = null;
  };

  const playTrial = useCallback(async (s: EngineState) => {
    stopPolling();
    setPhase('playing');
    setLit(null);
    await prepareAudio();
    const p = player.current;
    if (!p) return;
    p.play(trialUri(currentFrequency(s), s.target));

    const started = Date.now();
    let sawPlaying = false;
    poll.current = setInterval(() => {
      const t = p.currentTime;
      if (p.playing) sawPlaying = true;
      setLit(intervalAt(t));
      const finished =
        (sawPlaying && !p.playing) ||
        t >= TRIAL_DURATION_S - 0.05 ||
        Date.now() - started > (TRIAL_DURATION_S + 3) * 1000; // safety net
      if (finished) {
        stopPolling();
        p.stop();
        setLit(null);
        setPhase('answer');
        // Render the next level's files while the user decides.
        const nextHz = FREQUENCIES_HZ[s.freqIndex + 1];
        if (nextHz) setTimeout(() => prepareFrequency(nextHz), 50);
      }
    }, 40);
  }, []);

  useEffect(() => {
    player.current = new TonePlayer();
    prepareFrequency(currentFrequency(engine));
    const first = setTimeout(() => playTrial(engine), 600);
    return () => {
      clearTimeout(first);
      stopPolling();
      player.current?.release();
      player.current = null;
    };
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = async (s: EngineState) => {
    setPhase('finishing');
    stopPolling();
    player.current?.stop();
    const age = await loadAge();
    const r = await saveResult({ maxHz: s.passedHz, age, ceilingReached: s.ceilingReached });
    router.replace({ pathname: '/result', params: { id: r.id } });
  };

  const onAnswer = (choice: Interval) => {
    if (phase !== 'answer') return;
    Haptics.selectionAsync();
    const next = answer(engine, choice);
    setEngine(next);
    if (next.done) {
      finish(next);
      return;
    }
    if (next.freqIndex > engine.freqIndex) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPhase('playing');
    setTimeout(() => playTrial(next), 700);
  };

  const freq = currentFrequency(engine);
  const trialNo = engine.correctInBlock + 1;

  return (
    <Screen scroll={false}>
      <View style={{ gap: 6 }}>
        <Text style={styles.muted}>
          Level {engine.freqIndex + 1} of {FREQUENCIES_HZ.length}
          {engine.retryUsed ? '  ·  second chance' : ''}
        </Text>
        <View style={local.track}>
          <View style={[local.fill, { width: `${progress(engine) * 100}%` }]} />
        </View>
      </View>

      <View style={{ alignItems: 'center', marginTop: 12 }}>
        <Text style={local.freq}>{formatKHz(freq)}</Text>
        <Text style={styles.muted}>
          Round {Math.min(trialNo, TRIALS_PER_BLOCK)} of {TRIALS_PER_BLOCK}
          {engine.passedHz ? `  ·  best so far ${formatKHz(engine.passedHz)}` : ''}
        </Text>
      </View>

      <Text style={[styles.body, { textAlign: 'center', minHeight: 48 }]}>
        {phase === 'playing' ? 'Listen…' : phase === 'answer' ? 'Which one had the tone?' : 'Saving your result…'}
      </Text>

      <View style={local.row}>
        {(['A', 'B'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityLabel={`Interval ${k}`}
            disabled={phase !== 'answer'}
            onPress={() => onAnswer(k)}
            style={({ pressed }) => [
              local.pad,
              lit === k && local.padLit,
              phase === 'answer' && local.padReady,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[local.padText, lit === k && { color: colors.accentText }]}>{k}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flex: 1 }} />
      <Button
        title="Replay"
        variant="secondary"
        disabled={phase !== 'answer'}
        onPress={() => playTrial(engine)}
      />
      <Button
        title="Stop test"
        variant="secondary"
        disabled={phase === 'finishing'}
        onPress={() => finish({ ...engine, done: true })}
      />
    </Screen>
  );
}

const local = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: colors.card, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.accent },
  freq: { color: colors.text, fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 16 },
  pad: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 24,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padLit: { backgroundColor: colors.accent, borderColor: colors.accent },
  padReady: { borderColor: colors.accent },
  padText: { color: colors.text, fontSize: 64, fontWeight: '800' },
});
