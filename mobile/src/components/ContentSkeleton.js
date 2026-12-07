import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useLumenColors, useLumenTheme } from '../styles';

export default function ContentSkeleton({ count = 2, profile = false, variant }) {
  const colors = useLumenColors();
  const { reduceMotion } = useLumenTheme();
  const [pulse] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  const fill = { backgroundColor: colors.skeleton };
  const cardStyle = [
    styles.card,
    { borderColor: colors.glassBorder, backgroundColor: colors.glass },
  ];

  return (
    <Animated.View
      accessibilityLabel="Loading content"
      accessibilityRole="progressbar"
      style={{ opacity: reduceMotion ? 0.85 : pulse, gap: 12 }}
    >
      {profile ? (
        <>
          <View style={[...cardStyle, styles.profile]}>
            <View style={[styles.avatar, fill]} />
            <View style={[styles.line, { width: '48%' }, fill]} />
            <View style={[styles.line, styles.short, fill]} />
            <View style={styles.row}>
              <View style={[styles.pill, fill]} />
              <View style={[styles.pill, fill]} />
            </View>
          </View>
          <View style={cardStyle}>
            <View style={[styles.line, { width: '60%' }, fill]} />
            <View style={[styles.line, { width: '75%' }, fill]} />
          </View>
        </>
      ) : variant === 'home' ? (
        <>
          <View style={[styles.spotlight, { backgroundColor: colors.darkSurface, borderColor: colors.darkBorder }]}>
            <View style={[styles.line, { width: '34%', backgroundColor: 'rgba(147,204,255,0.22)' }]} />
            <View style={[styles.line, { width: '66%', height: 18, backgroundColor: 'rgba(248,249,255,0.18)' }]} />
            <View style={[styles.line, { width: '50%', backgroundColor: 'rgba(156,172,197,0.2)' }]} />
          </View>
          {Array.from({ length: count }, (_, idx) => (
            <View key={idx} style={cardStyle}>
              <View style={[styles.thumb, fill]} />
              <View style={[styles.line, { width: '28%' }, fill]} />
              <View style={[styles.line, { width: '64%' }, fill]} />
            </View>
          ))}
        </>
      ) : (
        Array.from({ length: count }, (_, index) => (
          <View key={index} style={cardStyle}>
            {variant === 'detail' && index === 0 ? <View style={[styles.thumb, fill]} /> : null}
            <View style={[styles.line, fill]} />
            <View style={[styles.line, styles.short, fill]} />
          </View>
        ))
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, borderRadius: 24, borderWidth: 1, padding: 18 },
  spotlight: { gap: 12, borderRadius: 24, borderWidth: 1, padding: 18, minHeight: 148, justifyContent: 'center' },
  profile: { alignItems: 'center', paddingVertical: 24 },
  avatar: { height: 96, width: 96, borderRadius: 48 },
  thumb: { height: 84, width: '100%', borderRadius: 16 },
  row: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 4 },
  pill: { flex: 1, height: 44, borderRadius: 22 },
  line: { width: '68%', height: 14, borderRadius: 7 },
  short: { width: '42%', height: 10 },
});
