import Svg, { Circle, Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

export default function LumenOrbit({ style }) {
  return (
    <Svg style={style} width="100%" height="100%" viewBox="0 0 390 340" preserveAspectRatio="xMidYMid slice" accessible={false}>
      <Defs>
        <RadialGradient id="lumen-glow" cx="75%" cy="18%" rx="65%" ry="70%">
          <Stop offset="0" stopColor="#54B3F8" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#031427" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="lumen-indigo" cx="0%" cy="100%" rx="64%" ry="60%">
          <Stop offset="0" stopColor="#494BD6" stopOpacity={0.36} />
          <Stop offset="1" stopColor="#031427" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="390" height="340" fill="#031427" />
      <Rect width="390" height="340" fill="url(#lumen-glow)" />
      <Rect width="390" height="340" fill="url(#lumen-indigo)" />
      <Ellipse cx={195} cy={170} rx={144} ry={93} rotation={-28} origin="195, 170" fill="none" stroke="#93CCFF" strokeOpacity={0.3} />
      <Ellipse cx={195} cy={170} rx={159} ry={105} rotation={35} origin="195, 170" fill="none" stroke="#93CCFF" strokeOpacity={0.22} />
      <Circle cx={72} cy={221} r={3} fill="#54B3F8" />
      <Circle cx={318} cy={93} r={4} fill="#93CCFF" />
      <Circle cx={302} cy={263} r={2} fill="#54B3F8" />
    </Svg>
  );
}
