import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';
import { loadAge, saveAge } from '../storage/results';
import { Button, Card, Screen, colors, styles } from '../ui/kit';

export default function Intro() {
  const [age, setAge] = useState('');

  useEffect(() => {
    loadAge().then((a) => a != null && setAge(String(a)));
  }, []);

  const start = async () => {
    const n = parseInt(age, 10);
    await saveAge(Number.isFinite(n) && n > 0 && n < 120 ? n : null);
    router.push('/calibrate');
  };

  return (
    <Screen>
      <Image source={require('../../assets/splash-icon.png')} style={{ width: 120, height: 120, alignSelf: 'center' }} />
      <Text style={styles.h1}>Can you hear what others can't?</Text>
      <Text style={styles.body}>
        Most adults can't hear above 15 to 17 kHz. A rare few still hear 20 kHz and beyond. This test climbs from 8 kHz
        upward to find your personal limit.
      </Text>

      <Card>
        <Text style={styles.h2}>How it works</Text>
        <Text style={styles.body}>
          Each round plays two intervals, <Text style={{ fontWeight: '800' }}>A</Text> and{' '}
          <Text style={{ fontWeight: '800' }}>B</Text>. Only one has the high tone. Tap the one that had it. Guessing won't
          get you far: you need 3 out of 3 right to move up.
        </Text>
      </Card>

      <Card style={{ borderColor: colors.danger }}>
        <Text style={[styles.h2, { color: colors.danger }]}>Protect your ears</Text>
        <Text style={styles.body}>
          • Start with your volume low. You'll set it on the next screen.{'\n'}• Never raise the volume to "find" a tone
          you can't hear.{'\n'}• Stop right away if anything is uncomfortable.
        </Text>
      </Card>

      <Card>
        <Text style={styles.h2}>For best results</Text>
        <Text style={styles.body}>
          • Use wired headphones in a quiet room. Bluetooth codecs and phone speakers mangle very high frequencies.
          {'\n'}• Turn off sound effects: Dolby Atmos, Equalizer and Adapt Sound (Samsung: Settings › Sounds and
          vibration › Sound quality and effects).{'\n'}• You'll hear a soft hiss in the background. That's on purpose:
          it hides distortion so only the real tone counts. Listen for a thin, high whistle on top of it.
        </Text>
      </Card>

      <View style={{ gap: 6 }}>
        <Text style={styles.muted}>Your age (optional, compares you to people your age)</Text>
        <TextInput
          value={age}
          onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          maxLength={3}
          placeholder="e.g. 28"
          placeholderTextColor={colors.muted}
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 14,
            color: colors.text,
            fontSize: 17,
          }}
        />
      </View>

      <Button title="Start" onPress={start} />
      <Button title="Past results" variant="secondary" onPress={() => router.push('/history')} />
      <Text style={[styles.muted, { textAlign: 'center' }]}>For fun and curiosity. Not a medical hearing test.</Text>
    </Screen>
  );
}
