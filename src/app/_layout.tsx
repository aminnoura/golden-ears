import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AnimatedSplash } from '../ui/AnimatedSplash';
import { colors } from '../ui/kit';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Golden Ears' }} />
        <Stack.Screen name="calibrate" options={{ title: 'Set volume' }} />
        <Stack.Screen name="test" options={{ title: 'Listening test', gestureEnabled: false }} />
        <Stack.Screen name="result" options={{ title: 'Your result', headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
      </Stack>
      <AnimatedSplash />
    </>
  );
}
