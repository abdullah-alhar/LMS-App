import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useLumenTheme } from '../styles';

export default function DriftingBackdrop({ children, duration = 12000, testID }) {
  const { reduceMotion } = useLumenTheme();
  const [phase] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      phase.setValue(0);
      return;
    }
    const move = (toValue) => Animated.timing(phase, {
      toValue, duration: duration / 2, easing: Easing.inOut(Easing.sin),
      useNativeDriver: true, isInteraction: false,
    });
    const drift = Animated.loop(Animated.sequence([move(1), move(0)]));
    drift.start();
    return () => drift.stop();
  }, [duration, phase, reduceMotion]);

  return (
    <View testID={testID} accessible={false} pointerEvents="none" style={styles.frame}>
      <Animated.View style={[StyleSheet.absoluteFill, !reduceMotion && { transform: [
        { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1.03, 1.08] }) },
        { translateX: phase.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
      ] }]}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
