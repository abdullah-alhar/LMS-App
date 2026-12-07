import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import AppButton from '../components/AppButton';
import LumenOrbit from '../components/LumenOrbit';
import ThemeSwitch from '../components/ThemeSwitch';
import { useLumenColors, useLumenTheme } from '../styles';
import { welcomeArt } from '../styles/lumenArtwork';

export default function GetStartedScreen() {
  const colors = useLumenColors();
  const { reduceMotion } = useLumenTheme();
  const [floatY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, { toValue: -8, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(floatY, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [floatY, reduceMotion]);

  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <LumenOrbit style={StyleSheet.absoluteFill} />
        <View style={styles.topActions}>
          <ThemeSwitch onDarkSurface />
        </View>
        <Animated.View style={[styles.artFrame, { transform: [{ translateY: floatY }] }]}>
          <View style={styles.previewCard}>
            <Text style={styles.previewMono}>MY COURSES</Text>
            <Text style={styles.previewTitle}>Learning workspace</Text>
            <View style={styles.previewBar} />
            <View style={[styles.previewBar, { width: '58%' }]} />
          </View>
          <Image
            source={welcomeArt}
            accessibilityLabel="Interactive Lumen learning workspace with course modules and progress ring"
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        </Animated.View>
      </View>

      <View style={[styles.sheet, { backgroundColor: colors.page }]}>
        <Text style={[styles.wordmark, { color: colors.primary }]}>LUMEN</Text>
        <View style={styles.copyBlock}>
          <Text accessibilityRole="header" style={[styles.headline, { color: colors.text }]}>
            Let’s Get You Set Up for Learning
          </Text>
          <Text style={[styles.body, { color: colors.mutedText }]}>
            Organize your courses, track progress, and stay on top of every session in one clear workspace.
          </Text>
        </View>
        <AppButton onPress={() => router.replace('/login')} style={styles.cta}>
          <Text style={styles.ctaText}>Get started</Text>
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#031427' },
  hero: {
    flex: 1,
    minHeight: 340,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topActions: {
    position: 'absolute',
    top: 16,
    right: 20,
    zIndex: 10,
  },
  artFrame: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 1.08,
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B1C30',
    borderWidth: 1,
    borderColor: 'rgba(147,204,255,0.32)',
  },
  previewCard: {
    width: '74%',
    borderRadius: 22,
    padding: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(147,204,255,0.45)',
    backgroundColor: '#0B1C30',
  },
  previewMono: { color: '#93CCFF', fontSize: 11, fontFamily: 'LumenMono', letterSpacing: 0.6 },
  previewTitle: { color: '#F8F9FF', fontSize: 22, fontFamily: 'LumenDisplay' },
  previewBar: { borderRadius: 5, height: 8, width: '80%', backgroundColor: '#284866' },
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
    maxWidth: 320,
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
  cta: { width: '100%', marginTop: 4 },
  ctaText: { color: '#001D31', fontFamily: 'LumenDisplay', fontSize: 15, fontWeight: '700' },
});
