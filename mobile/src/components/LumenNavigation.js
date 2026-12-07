import { Link } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useLumenColors } from '../styles';

function TabIcon({ name, active, color }) {
  const strokeWidth = active ? 1.9 : 1.7;
  if (name === 'Home') {
    return (
      <Svg accessible={false} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
        <Path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </Svg>
    );
  }
  if (name === 'Courses' || name === 'Browse') {
    return (
      <Svg accessible={false} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
      </Svg>
    );
  }
  if (name === 'Materials') {
    return (
      <Svg accessible={false} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 3v12" />
        <Path d="m8 11 4 4 4-4" />
        <Path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4" />
      </Svg>
    );
  }
  if (name === 'Tasks') {
    return (
      <Svg accessible={false} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="m9 11 3 3L22 4" />
        <Path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </Svg>
    );
  }
  if (name === 'Users') {
    return (
      <Svg accessible={false} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <Circle cx={9} cy={7} r={4} />
        <Path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </Svg>
    );
  }
  return (
    <Svg accessible={false} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <Circle cx={12} cy={7} r={4} />
    </Svg>
  );
}

export default function LumenNavigation({ role = 'student', current }) {
  const colors = useLumenColors();
  const thirdTab = role === 'admin'
    ? { title: 'Users', href: '/manage-users' }
    : role === 'lecturer'
      ? { title: 'Materials', href: '/materials' }
      : { title: 'Tasks', href: '/tasks' };

  const tabs = [
    { title: 'Home', href: '/home' },
    { title: role === 'student' ? 'Browse' : 'Courses', href: '/browse-courses' },
    thirdTab,
    { title: 'Profile', href: '/profile' },
  ];

  return (
    <View pointerEvents="box-none" style={styles.floatingWrap}>
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            borderColor: colors.glassBorder,
            backgroundColor: colors.glassNav,
            shadowColor: colors.shadowColor,
          },
        ]}
      >
        {tabs.map(({ title, href }) => {
          const selected = current === href;
          const tint = selected ? colors.primary : colors.mutedText;
          return (
            <Link key={href} href={href} dismissTo asChild>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={StyleSheet.flatten([
                  styles.tab,
                  selected && { backgroundColor: colors.glassActive },
                ])}
              >
                <TabIcon name={title} active={selected} color={tint} />
                <Text style={[styles.label, { color: tint }]}>{title}</Text>
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 14,
    zIndex: 30,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    maxWidth: 370,
    flexDirection: 'row',
    padding: 6,
    gap: 4,
    borderWidth: 1,
    borderRadius: 9999,
    ...Platform.select({
      ios: { shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.14, shadowRadius: 24 },
      android: { elevation: 10 },
      web: { backdropFilter: 'blur(24px) saturate(180%)', boxShadow: '0 14px 36px rgba(3,20,39,0.14)' },
    }),
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 48,
    borderRadius: 9999,
  },
  label: {
    fontFamily: 'LumenMono',
    fontSize: 11,
    letterSpacing: 0.4,
  },
});
