import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, Text, View } from 'react-native';
import { loadResults, type StoredResult } from '../storage/results';
import { ageNormHz, formatKHz, tierFor } from '../test/norms';
import { Button, Card, Screen, colors, styles } from '../ui/kit';

export default function Result() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [result, setResult] = useState<StoredResult | null>(null);

  useEffect(() => {
    loadResults().then((all) => setResult(all.find((r) => r.id === id) ?? null));
  }, [id]);

  if (!result) return <Screen>{null}</Screen>;

  const tier = tierFor(result.maxHz);
  const norm = result.age != null ? ageNormHz(result.age) : null;
  const diff = norm != null && result.maxHz != null ? (result.maxHz - norm) / 1000 : null;

  const share = () =>
    Share.share({
      message: `${tier.emoji} I can hear up to ${formatKHz(result.maxHz)} (“${tier.title}”) on the Golden Ears hearing test. How high can you go?`,
    });

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
        <Text style={{ fontSize: 64 }}>{tier.emoji}</Text>
        <Text style={[styles.h1, { color: tier.color, textAlign: 'center' }]}>{tier.title}</Text>
        <Text style={styles.muted}>Highest frequency you heard</Text>
        <Text style={{ color: colors.text, fontSize: 64, fontWeight: '800' }}>{formatKHz(result.maxHz)}</Text>
      </View>

      <Card>
        <Text style={styles.body}>{tier.blurb}</Text>
        {diff != null && norm != null && (
          <Text style={[styles.body, { color: diff >= 0 ? colors.good : colors.muted }]}>
            {diff >= 0
              ? `That's ${diff.toFixed(1)} kHz above the typical limit for age ${result.age} (≈ ${formatKHz(norm)}).`
              : `The typical limit for age ${result.age} is about ${formatKHz(norm)}.`}
          </Text>
        )}
      </Card>

      {result.ceilingReached && (
        <Card style={{ borderColor: colors.accent }}>
          <Text style={styles.h2}>You passed every level!</Text>
          <Text style={styles.body}>
            Hearing 22 kHz is extremely rare. Some headphones distort at very high frequencies, producing lower sounds
            you can hear. Try again with different wired headphones to confirm.
          </Text>
        </Card>
      )}

      <Card>
        <Text style={styles.h2}>Keep in mind</Text>
        <Text style={styles.muted}>
          Your result can't be higher than what your phone and headphones can play. Many phone speakers and Bluetooth
          headphones cut off around 16 to 20 kHz, so a low result may be your equipment, not your ears. This is not a
          medical test. If you're worried about your hearing, see an audiologist.
        </Text>
      </Card>

      <Button title="Share result" onPress={share} />
      <Button title="Test again" variant="secondary" onPress={() => router.replace('/calibrate')} />
      <Button title="Home" variant="secondary" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
