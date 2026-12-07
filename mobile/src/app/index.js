import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import LumenOrbit from '../components/LumenOrbit';
import { useLumenTheme } from '../styles';
import { splashArt } from '../styles/lumenArtwork';
import { getCurrentUser } from '../services/authService';
import { clearSessionToken, getSession } from '../services/sessionStorage';

const LETTERS = ['L', 'U', 'M', 'E', 'N'];

export default function SplashScreen() {
  const { reduceMotion } = useLumenTheme();
  const [spin] = useState(() => new Animated.Value(0));
  const [halo] = useState(() => new Animated.Value(0.7));
  const [exit] = useState(() => new Animated.Value(0));
  const navigatedRef = useRef(false);
  const destinationRef = useRef(null);

  useEffect(() => {
    if (reduceMotion) return;
    const orbitAnim = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const haloAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, { toValue: 1, duration: 2400, useNativeDriver: true }),
        Animated.timing(halo, { toValue: 0.7, duration: 2400, useNativeDriver: true }),
      ]),
    );
    orbitAnim.start();
    haloAnim.start();
    return () => {
      orbitAnim.stop();
      haloAnim.stop();
    };
  }, [halo, reduceMotion, spin]);

  const navigateNow = (target) => {
    if (navigatedRef.current || !target) return;
    navigatedRef.current = true;
    if (reduceMotion) {
      router.replace(target);
      return;
    }
    Animated.timing(exit, {
      toValue: 1,
      duration: 320,
      easing: Easing.bezier(0.7, 0, 0.25, 1),
      useNativeDriver: true,
    }).start(() => router.replace(target));
  };

  useEffect(() => {
    let active = true;
    const resolveRoute = async () => {
      try {
        const session = await getSession();
        if (!session?.token) return '/get-started';
        await getCurrentUser();
        return '/home';
      } catch (error) {
        if (error?.response?.status === 401) {
          await clearSessionToken().catch(() => {});
        }
        return '/login';
      }
    };

    const routePromise = resolveRoute().then((target) => {
      if (active) destinationRef.current = target;
      return target;
    });

    const minDelay = new Promise((resolve) => setTimeout(resolve, 900));
    Promise.all([routePromise, minDelay]).then(([target]) => {
      if (active) navigateNow(target);
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scale = exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const opacity = exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Pressable
      accessibilityLabel="Lumen"
      onPress={() => destinationRef.current && navigateNow(destinationRef.current)}
      style={styles.page}
    >
      <Animated.View style={[styles.stage, { transform: [{ scale }], opacity }]}>
        <LumenOrbit style={StyleSheet.absoluteFill} />
        <Image source={splashArt} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} resizeMode="cover" accessible={false} />
        <View style={styles.vignette} pointerEvents="none" />
        <Animated.View style={[styles.halo, { opacity: halo }]} pointerEvents="none" />
        <Animated.View
          style={[
            styles.orbit,
            {
              transform: [
                {
                  rotate: spin.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            },
          ]}
          pointerEvents="none"
        >
          <View style={styles.node} />
        </Animated.View>
        <View accessibilityRole="header" accessibilityLabel="Lumen" style={styles.wordmarkRow}>
          {LETTERS.map((letter) => (
            <Text key={letter} style={styles.brand}>
              {letter}
            </Text>
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#031427' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3, 20, 39, 0.52)',
  },
  halo: {
    position: 'absolute',
    width: 240,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(84, 179, 248, 0.16)',
  },
  orbit: {
    position: 'absolute',
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 1,
    borderColor: 'rgba(147,204,255,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  node: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#54B3F8',
    top: 12,
    right: 49,
  },
  wordmarkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  brand: {
    color: '#F8F9FF',
    fontSize: 48,
    lineHeight: 52,
    fontFamily: 'LumenDisplay',
    letterSpacing: 2,
  },
});
