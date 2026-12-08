import ThemeSwitch from './ThemeSwitch';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import DriftingBackdrop from './DriftingBackdrop';
import KeyboardForm from './KeyboardForm';
import { authArt } from '../styles/lumenArtwork';
import { useLumenColors } from '../styles';

export default function AuthScene({
  heading,
  accentText = '',
  headingAfter = '',
  heroArt = authArt,
  heroMinHeight = 268,
  backHref,
  backLabel = 'Back to Login',
  sheetOverlap = false,
  children,
}) {
  const colors = useLumenColors();

  return (
    <KeyboardForm style={{ backgroundColor: colors.page }} contentContainerStyle={styles.page}>
      <View style={[styles.hero, { minHeight: heroMinHeight }]}>
        <DriftingBackdrop>
          <Image source={heroArt} style={styles.art} resizeMode="cover" accessible={false} />
        </DriftingBackdrop>
        <View style={[styles.heroContent, sheetOverlap && styles.heroContentOverlap]}>
          <View style={styles.headerRow}>
            {backHref ? (
              <Link href={backHref} dismissTo asChild>
                <Pressable accessibilityRole="button" accessibilityLabel={backLabel} style={styles.backPill}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#F8F9FF" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="m15 18-6-6 6-6" />
                  </Svg>
                  <Text style={styles.backText}>{backLabel}</Text>
                </Pressable>
              </Link>
            ) : (
              <Text style={styles.brand}>LUMEN</Text>
            )}
            <View style={styles.rightCluster}>
              {backHref ? <Text style={styles.brand}>LUMEN</Text> : null}
              <ThemeSwitch onDarkSurface />
            </View>
          </View>

          <Text accessibilityRole="header" style={styles.heading}>
            {heading}
            {accentText ? <Text style={styles.accent}>{accentText}</Text> : null}
            {headingAfter}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.page },
          sheetOverlap && styles.sheetOverlap,
        ]}
      >
        {children}
      </View>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, backgroundColor: '#031427' },
  hero: { backgroundColor: '#031427', overflow: 'hidden' },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  heroContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },
  heroContentOverlap: { paddingTop: 16, paddingBottom: 48 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backPill: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 9999,
    backgroundColor: 'rgba(11, 28, 48, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.24)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    color: '#F8F9FF',
    fontFamily: 'LumenBody',
    fontSize: 13,
    fontWeight: '500',
  },
  brand: {
    color: '#F8F9FF',
    fontFamily: 'LumenDisplay',
    letterSpacing: -0.2,
    fontSize: 17,
  },
  heading: {
    color: '#F8F9FF',
    fontSize: 28,
    lineHeight: 32,
    fontFamily: 'LumenDisplay',
    letterSpacing: -0.7,
  },
  accent: {
    color: '#93CCFF',
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
    gap: 16,
  },
  sheetOverlap: {
    marginTop: -24,
  },
});
