import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { ClipPath, Defs, G, Image, Line, Polygon, Rect } from 'react-native-svg';

const DURATION = 1200;

export default function ThemeWipe({ snapshot, previousColor, onFinish }) {
  const { width, height } = useWindowDimensions();
  const [p, setP] = useState(0);

  useEffect(() => {
    const progress = new Animated.Value(0);
    const listenerId = progress.addListener(({ value }) => {
      setP(value);
    });
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION,
      easing: Easing.bezier(0.7, 0, 0.25, 1),
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) onFinish();
    });
    return () => {
      progress.removeListener(listenerId);
      animation.stop();
    };
  }, [onFinish]);

  const w = Math.max(1, width);
  const h = Math.max(1, height);
  // Diagonal edge x/w + y/h = 2*p sweeps from top-left (0,0) to bottom-right (w,h).
  const xEdge = 2 * p * w;
  const yEdge = 2 * p * h;
  const points = `${xEdge},0 ${3 * w},0 ${3 * w},${3 * h} 0,${3 * h} 0,${yEdge}`;

  return (
    <View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill, { zIndex: 9999 }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        <Defs>
          <ClipPath id="lumen-theme-wipe">
            <Polygon points={points} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#lumen-theme-wipe)">
          <Rect width={w} height={h} fill={previousColor} />
          {snapshot ? (
            <Image href={{ uri: snapshot }} width={w} height={h} preserveAspectRatio="none" />
          ) : null}
        </G>
        <Line
          x1={xEdge}
          y1={0}
          x2={0}
          y2={yEdge}
          stroke="#54B3F8"
          strokeWidth={2}
          strokeOpacity={0.75}
        />
      </Svg>
    </View>
  );
}
