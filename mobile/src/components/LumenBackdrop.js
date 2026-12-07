import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useLumenColors, useLumenTheme } from '../styles';

export default function LumenBackdrop() {
  const colors = useLumenColors();
  const { mode } = useLumenTheme();
  const dark = mode === 'dark';

  return (
    <View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill, { backgroundColor: colors.page }]}>
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="lumen-bg-sky" cx="90%" cy="4%" rx="55%" ry="42%">
            <Stop offset="0" stopColor="#54B3F8" stopOpacity={dark ? 0.18 : 0.22} />
            <Stop offset="1" stopColor="#54B3F8" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="lumen-bg-indigo" cx="10%" cy="78%" rx="55%" ry="40%">
            <Stop offset="0" stopColor="#494BD6" stopOpacity={dark ? 0.20 : 0.12} />
            <Stop offset="1" stopColor="#494BD6" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="390" height="844" fill="url(#lumen-bg-sky)" />
        <Rect width="390" height="844" fill="url(#lumen-bg-indigo)" />
      </Svg>
    </View>
  );
}
