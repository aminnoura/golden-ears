import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { colors } from './kit';

SplashScreen.preventAutoHideAsync();

const LOGO = require('../../assets/splash-icon.png');

/**
 * Picks up where the native splash leaves off: the same logo on the same
 * background, then the wordmark fades in and the whole layer fades away.
 */
export function AnimatedSplash() {
  const [visible, setVisible] = useState(true);
  const logoY = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const text = useRef(new Animated.Value(0)).current;
  const layer = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoY, { toValue: -50, duration: 450, easing: ease, useNativeDriver: true }),
        Animated.timing(logoScale, { toValue: 0.85, duration: 450, easing: ease, useNativeDriver: true }),
        Animated.timing(text, { toValue: 1, duration: 450, delay: 150, easing: ease, useNativeDriver: true }),
      ]),
      Animated.delay(450),
      Animated.timing(layer, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => setVisible(false));
  }, [logoY, logoScale, text, layer]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, local.root, { opacity: layer }]}
      onLayout={() => SplashScreen.hide()}
    >
      <Animated.Image
        source={LOGO}
        style={[local.logo, { transform: [{ translateY: logoY }, { scale: logoScale }] }]}
      />
      <Animated.View
        style={[
          local.textBox,
          { opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
        ]}
      >
        <Text style={local.title}>Golden Ears</Text>
        <Text style={local.tagline}>How high can you hear?</Text>
      </Animated.View>
    </Animated.View>
  );
}

const local = StyleSheet.create({
  root: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  logo: { width: 220, height: 220 },
  textBox: { position: 'absolute', top: '58%', alignItems: 'center', gap: 6 },
  title: { color: colors.accent, fontSize: 36, fontWeight: '800', letterSpacing: 0.5 },
  tagline: { color: colors.muted, fontSize: 16 },
});
