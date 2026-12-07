import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import ThemeWipe from '../components/ThemeWipe';
import { LumenTheme } from '../styles';
import { colors, darkColors } from '../styles/theme';

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    LumenBody: require('../../assets/lumen/InterRegular.ttf'),
    LumenDisplay: require('../../assets/lumen/InterDisplay.ttf'),
    LumenMono: require('../../assets/lumen/JetBrainsMonoMedium.ttf'),
  });
  const [mode, setMode] = useState('light');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [wipe, setWipe] = useState(null);
  const captureAreaRef = useRef(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduceMotion(value);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; subscription.remove(); };
  }, []);

  const backgroundColor = mode === 'dark' ? darkColors.page : colors.page;

  const toggle = useCallback(async () => {
    if (wipe) return;
    const nextMode = mode === 'dark' ? 'light' : 'dark';
    const previousColor = mode === 'dark' ? darkColors.page : colors.page;

    if (reduceMotion) {
      setMode(nextMode);
      return;
    }

    let snapshot = null;
    if (Platform.OS !== 'web' && captureAreaRef.current) {
      try {
        snapshot = await captureRef(captureAreaRef.current, {
          format: 'png',
          quality: 0.85,
          result: 'data-uri',
        });
      } catch {
        snapshot = null;
      }
    }

    setWipe({ snapshot, previousColor, key: Date.now() });
    setMode(nextMode);
  }, [mode, reduceMotion, wipe]);

  const finishWipe = useCallback(() => setWipe(null), []);

  if (!fontsReady && !fontError) return null;

  const tabAnimation = reduceMotion ? 'none' : 'fade';
  const pushAnimation = reduceMotion ? 'none' : 'slide_from_right';

  return (
    <LumenTheme.Provider value={{ mode, toggle, reduceMotion }}>
      <View style={{ flex: 1, backgroundColor }}>
        <View ref={captureAreaRef} collapsable={false} style={{ flex: 1, backgroundColor }}>
          <SafeAreaView style={{ flex: 1, backgroundColor }} edges={['top', 'right', 'bottom', 'left']}>
            <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
            <Stack
              screenOptions={{
                headerShown: false,
                animation: pushAnimation,
                animationDuration: 280,
                contentStyle: { backgroundColor },
              }}
            >
              <Stack.Screen name="index" options={{ animation: tabAnimation }} />
              <Stack.Screen name="get-started" options={{ animation: tabAnimation }} />
              <Stack.Screen name="login" options={{ animation: tabAnimation }} />
              <Stack.Screen name="register" options={{ animation: pushAnimation }} />
              <Stack.Screen name="forgot-password" options={{ animation: pushAnimation }} />
              <Stack.Screen name="pending-approval" options={{ animation: pushAnimation }} />
              <Stack.Screen name="home" options={{ animation: tabAnimation, animationDuration: 220 }} />
              <Stack.Screen name="browse-courses" options={{ animation: tabAnimation, animationDuration: 220 }} />
              <Stack.Screen name="tasks" options={{ animation: tabAnimation, animationDuration: 220 }} />
              <Stack.Screen name="materials" options={{ animation: tabAnimation, animationDuration: 220 }} />
              <Stack.Screen name="manage-users" options={{ animation: tabAnimation, animationDuration: 220 }} />
              <Stack.Screen name="profile" options={{ animation: tabAnimation, animationDuration: 220 }} />
              <Stack.Screen
                name="enroll-in-course"
                options={{
                  presentation: 'modal',
                  animation: reduceMotion ? 'none' : 'slide_from_bottom',
                }}
              />
            </Stack>
          </SafeAreaView>
        </View>
        {wipe ? (
          <ThemeWipe
            key={wipe.key}
            snapshot={wipe.snapshot}
            previousColor={wipe.previousColor}
            onFinish={finishWipe}
          />
        ) : null}
      </View>
    </LumenTheme.Provider>
  );
}
