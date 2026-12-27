import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { clearResults, loadResults, type StoredResult } from '../storage/results';
import { formatKHz, tierFor } from '../test/norms';
import { Button, Card, Screen, colors, styles } from '../ui/kit';

export default function History() {
  const [results, setResults] = useState<StoredResult[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadResults().then(setResults);
    }, []),
  );

  const best = results.reduce<number | null>((m, r) => (r.maxHz != null && (m == null || r.maxHz > m) ? r.maxHz : m), null);

  const confirmClear = () =>
    Alert.alert('Clear history?', 'This deletes all saved results.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => clearResults().then(() => setResults([])) },
    ]);

  if (results.length === 0) {
    return (
      <Screen>
        <Text style={styles.body}>No results yet. Take the test to see how high you can hear.</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Card>
        <Text style={styles.muted}>Personal best</Text>
        <Text style={[styles.h1, { color: tierFor(best).color }]}>
          {tierFor(best).emoji} {formatKHz(best)}
        </Text>
      </Card>
      {results.map((r) => {
        const tier = tierFor(r.maxHz);
        return (
          <View
            key={r.id}
            style={{ flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 10 }}
          >
            <View>
              <Text style={styles.body}>{new Date(r.date).toLocaleString()}</Text>
              <Text style={[styles.muted, { color: tier.color }]}>{tier.title}</Text>
            </View>
            <Text style={[styles.h2, { fontVariant: ['tabular-nums'] }]}>{formatKHz(r.maxHz)}</Text>
          </View>
        );
      })}
      <Button title="Clear history" variant="secondary" onPress={confirmClear} />
    </Screen>
  );
}
