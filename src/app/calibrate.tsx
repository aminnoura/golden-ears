import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { TonePlayer, prepareAudio, referenceUri } from '../audio/tone';
import { Button, Card, Screen, styles } from '../ui/kit';

export default function Calibrate() {
  const player = useRef<TonePlayer | null>(null);
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    player.current = new TonePlayer();
    return () => player.current?.release();
  }, []);

  const playReference = async () => {
    await prepareAudio();
    player.current?.play(referenceUri());
    setPlayed(true);
  };

  return (
    <Screen>
      <Text style={styles.h1}>Set your volume</Text>
      <Card>
        <Text style={styles.body}>
          1. Put on your headphones.{'\n'}
          2. Turn your phone volume down low.{'\n'}
          3. Play the reference tone and raise the volume until it's{' '}
          <Text style={{ fontWeight: '800' }}>clearly audible but soft</Text>.{'\n'}
          4. Don't touch the volume during the test.
        </Text>
      </Card>
      <Text style={styles.muted}>
        The test tones play a bit louder than this reference, because human hearing is less sensitive at very high
        frequencies. If the reference is soft, the test stays comfortable. Don't turn it up during the test: louder
        makes headphones distort, and the distortion can give the answer away.
      </Text>
      <Button title={played ? 'Play reference again' : 'Play reference tone'} variant="secondary" onPress={playReference} />
      <Button title="Volume is set, begin test" disabled={!played} onPress={() => router.replace('/test')} />
    </Screen>
  );
}
