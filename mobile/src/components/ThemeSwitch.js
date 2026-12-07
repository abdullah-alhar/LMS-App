import { Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useLumenColors, useLumenTheme } from '../styles';

export default function ThemeSwitch({ onDarkSurface = false }) {
  const { mode, toggle } = useLumenTheme();
  const colors = useLumenColors();
  const dark = mode === 'dark';
  const isDarkBg = dark || onDarkSurface;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Dark appearance"
      accessibilityState={{ checked: dark }}
      onPress={toggle}
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: isDarkBg ? 'rgba(147, 204, 255, 0.24)' : colors.glassBorder,
          backgroundColor: isDarkBg ? 'rgba(11, 28, 48, 0.72)' : colors.glass,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Svg
        width={20}
        height={20}
        viewBox="0 0 24 24"
        fill="none"
        stroke={isDarkBg ? '#93CCFF' : colors.primary}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {dark ? (
          <>
            <Circle cx={12} cy={12} r={4} />
            <Path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19" />
          </>
        ) : (
          <Path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z" />
        )}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
