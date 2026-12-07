import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import ThemeSwitch from './ThemeSwitch';
import { useLumenColors } from '../styles';

export function LumenShellHeader({ title, right, showThemeSwitch = true }) {
  const colors = useLumenColors();

  return (
    <View style={styles.shellWrap}>
      <View style={styles.topRow}>
        <Text style={[styles.brand, { color: colors.text }]}>LUMEN</Text>
        <View style={styles.rightCluster}>
          {showThemeSwitch ? <ThemeSwitch /> : null}
          {right}
        </View>
      </View>
      {title ? (
        <Text accessibilityRole="header" style={[styles.displayTitle, { color: colors.text }]}>
          {title}
        </Text>
      ) : null}
    </View>
  );
}

export function LumenBackHeader({
  title,
  eyebrow,
  onBack,
  backHref = '/home',
  backLabel = 'Back',
  right,
  showThemeSwitch = true,
  largeTitle = false,
}) {
  const colors = useLumenColors();
  const handleBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) return router.back();
    return router.replace(backHref);
  };

  return (
    <View style={styles.backRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={handleBack}
        style={({ pressed }) => [
          styles.backButton,
          {
            backgroundColor: colors.glass,
            borderColor: colors.glassBorder,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="m15 18-6-6 6-6" />
        </Svg>
      </Pressable>

      <View style={styles.titleBlock}>
        {eyebrow ? (
          <Text numberOfLines={1} style={[styles.eyebrow, { color: colors.primary }]}>
            {eyebrow}
          </Text>
        ) : null}
        {title ? (
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[largeTitle ? styles.headlineLg : styles.headlineMd, { color: colors.text }]}
          >
            {title}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightCluster}>
        {right}
        {showThemeSwitch ? <ThemeSwitch /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shellWrap: { gap: 4, marginBottom: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  rightCluster: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  displayTitle: { fontFamily: 'LumenDisplay', fontSize: 32, lineHeight: 36, letterSpacing: -0.96, marginTop: 2 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1, minWidth: 0, gap: 1 },
  eyebrow: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
  headlineLg: { fontFamily: 'LumenDisplay', fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  headlineMd: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26, letterSpacing: -0.45 },
});
