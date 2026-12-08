import { SafeAreaView } from 'react-native-safe-area-context';
import ThemeSwitch from '../components/ThemeSwitch';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import DriftingBackdrop from '../components/DriftingBackdrop';
import { splashArt } from '../styles/lumenArtwork';
import { getCurrentUser } from '../services/authService';
import ErrorState from '../components/ErrorState';
import getErrorMessage from '../utils/getErrorMessage';
import { getSession } from '../services/sessionStorage';

export default function SplashScreen() {
  const leaving = useRef(false);

  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const advance = useRef(null);

  useEffect(() => {
    let active = true;

    async function destination() {
      try {
        const session = await getSession();
        if (active && session?.token) {
          await getCurrentUser();
          return '/home';
        }
      } catch (error) {
        if (active && error?.response?.status !== 401) setError(getErrorMessage(error, 'Could not check your saved login'));
        return null;
      }
      return '/get-started';
    }

    const route = destination();
    advance.current = async () => {
      const next = await route;
      if (!next || !active || leaving.current) return;
      leaving.current = true;
      router.replace(next);
    };
    const timer = setTimeout(advance.current, 1500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [retry]);

  if (error) return <SafeAreaView style={styles.page}><ErrorState message={error} onRetry={() => {
    setError('');
    setRetry((value) => value + 1);
  }} /></SafeAreaView>;

  return (
    <View style={styles.page}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Lumen"
        accessibilityHint="Continues to Lumen"
        onPress={() => advance.current?.()}
        style={styles.stage}
      >
        <DriftingBackdrop duration={16000} testID="splash-backdrop">
          <Image source={splashArt} style={styles.art} resizeMode="cover" accessible={false} />
        </DriftingBackdrop>
        <Text accessibilityRole="header" style={styles.brand}>LUMEN</Text>
      </Pressable>
      <SafeAreaView pointerEvents="box-none" edges={['top']} style={styles.themeArea}>
        <ThemeSwitch onDarkSurface />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  themeArea: { position: 'absolute', top: 0, right: 20, marginTop: 8 },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#031427',
  },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  brand: {
    color: '#F8F9FF',
    fontSize: 56,
    lineHeight: 56,
    fontFamily: 'LumenDisplay',
    letterSpacing: -2.24,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
