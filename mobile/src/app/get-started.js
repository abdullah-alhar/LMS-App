import ThemeSwitch from '../components/ThemeSwitch';
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import AppButton from '../components/AppButton';
import { useLumenColors, useLumenTheme } from '../styles';
import { welcomeArt } from '../styles/lumenArtwork';

export default function GetStartedScreen() {
  const colors = useLumenColors();
  const { reduceMotion } = useLumenTheme();
  const { height } = useWindowDimensions();
  const [floatY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) {
      floatY.setValue(0);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, { toValue: -8, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: true, isInteraction: false }),
        Animated.timing(floatY, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: true, isInteraction: false }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [floatY, reduceMotion]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={[styles.hero, { minHeight: Math.min(430, height * 0.48) }]}>
        <View style={styles.themeAction}><ThemeSwitch onDarkSurface /></View>
        <Animated.View style={[styles.artFrame, { transform: [{ translateY: floatY }] }]}>
          <Image
            source={welcomeArt}
            accessibilityLabel="Interactive Lumen learning workspace with course modules and progress ring"
            style={styles.art}
            resizeMode="contain"
          />
        </Animated.View>
      </View>

      <View style={[styles.sheet, { backgroundColor: colors.page }]}>
        <Text style={[styles.wordmark, { color: colors.primary }]}>LUMEN</Text>
        <View style={styles.copyBlock}>
          <Text accessibilityRole="header" style={[styles.headline, { color: colors.text }]}>
            {'Let’s Get You Set\nUp for Learning'}
          </Text>
          <Text style={[styles.body, { color: colors.mutedText }]}>
            Organize your courses, track progress, and stay on top of every session in one clear workspace.
          </Text>
        </View>
        <AppButton onPress={() => router.replace('/login')} style={styles.cta}>
          <Text style={styles.ctaText}>Get started</Text>
        </AppButton>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#031427' },
  content: { flexGrow: 1 },
  hero: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  themeAction: { position: 'absolute', right: 20, top: 12, zIndex: 1 },
  artFrame: { width: '100%', maxWidth: 360, aspectRatio: 1, borderRadius: 24, overflow: 'hidden' },
  art: { width: '100%', height: '100%' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    alignItems: 'center',
    gap: 16,
  },
  wordmark: {
    fontFamily: 'LumenDisplay',
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.45,
    textTransform: 'uppercase',
  },
  copyBlock: {
    maxWidth: 310,
    gap: 8,
    alignItems: 'center',
  },
  headline: {
    fontFamily: 'LumenDisplay',
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  body: {
    fontFamily: 'LumenBody',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  cta: { width: '100%', marginTop: 0 },
  ctaText: { color: '#001D31', fontFamily: 'LumenDisplay', fontSize: 15, fontWeight: '700' },
});
