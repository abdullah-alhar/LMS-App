import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import AppButton from '../components/AppButton';
import AuthScene from '../components/AuthScene';
import { getCurrentUser, login } from '../services/authService';
import { getSession, saveSessionToken } from '../services/sessionStorage';
import getErrorMessage from '../utils/getErrorMessage';
import { useLumenColors, useLumenStyles } from '../styles';

export default function LoginScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [loading, setLoading] = useState(false);

  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [restoring, setRestoring] = useState(true);
  useEffect(() => {
    let active = true;
    const restoreLogin = async () => {
      try {
        const session = await getSession();
        if (!session?.token || !active) return;
        const { data: user } = await getCurrentUser();
        if (!active) return;
        if (!session.userId) await saveSessionToken(session.token, user._id);
        router.replace('/home');
      } catch (error) {
        if (!active) return;
        if (error?.response?.status === 401) {
          setCanRetry(false);
          setMessage('Your saved session expired. Please log in again.');
        } else {
          setCanRetry('restore');
          setMessage(getErrorMessage(error, 'Could not check your saved login'));
        }
      } finally {
        if (active) setRestoring(false);
      }
    };

    restoreLogin();
    return () => { active = false; };
  }, [restoreAttempt]);

  const handleLogin = async () => {
    setMessage('');
    setCanRetry(false);
    if (!email.trim() || !password) {
      setMessage('Enter your email and password.');
      return;
    }
    setLoading(true);

    try {
      const response = await login({ email: email.trim(), password });
      await saveSessionToken(response.data.token, response.data.user._id);
      router.replace('/home');
    } catch (err) {
      const errorMessage = getErrorMessage(err, 'Could not log in');
      if (err.response?.status === 403 && errorMessage.includes('waiting for admin approval')) {
        router.push('/pending-approval');
      } else {
        setCanRetry(!err.response || err.response.status >= 500);
        setMessage(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScene
      heading={"Log in to stay on\n"}
      accentText="top of your courses"
      headingAfter={"\nand sessions."}
    >
      <View style={local.headingWrap}>
        <Text accessibilityRole="header" style={[local.sheetHeading, { color: colors.text }]}>
          Welcome back
        </Text>
        <Link href="/register" asChild>
          <Pressable accessibilityRole="button" style={local.createLinkRow}>
            <Text style={[local.mutedSm, { color: colors.mutedText }]}>New here? </Text>
            <Text style={[local.accentSm, { color: colors.primary }]}>Create account</Text>
          </Pressable>
        </Link>
      </View>

      {message ? (
        <View
          style={[
            local.errorBanner,
            { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder },
          ]}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.danger} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx={12} cy={12} r={10} />
            <Line x1={12} x2={12} y1={8} y2={12} />
            <Line x1={12} x2={12.01} y1={16} y2={16} />
          </Svg>
          <Text accessibilityRole="alert" style={[local.errorText, { color: colors.text }]}>{message}</Text>
          {canRetry ? (
            <Pressable accessibilityRole="button" onPress={canRetry === 'restore' ? () => {
              setRestoring(true);
              setMessage('');
              setRestoreAttempt((value) => value + 1);
            } : handleLogin} style={local.forgotBtn} disabled={loading}>
              <Text style={[local.accentSm, { color: colors.primary }]}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={local.fieldGroup}>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>EMAIL</Text>
        <View style={[local.inputShell, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder }]}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Rect width={20} height={16} x={2} y={4} rx={2} />
            <Path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </Svg>
          <TextInput
            accessibilityLabel="Email"
            placeholder="Enter your email address"
            placeholderTextColor={colors.mutedText}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={[local.inputInner, { color: colors.text }]}
          />
        </View>
      </View>

      <View style={local.fieldGroup}>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>PASSWORD</Text>
        <View style={[local.inputShell, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder }]}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Rect width={18} height={11} x={3} y={11} rx={2} ry={2} />
            <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </Svg>
          <TextInput
            accessibilityLabel="Password"
            placeholder="Enter your password"
            placeholderTextColor={colors.mutedText}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            style={[local.inputInner, { color: colors.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            accessibilityState={{ selected: showPassword }}
            onPress={() => setShowPassword((value) => !value)}
            style={local.eyeBtn}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              {showPassword ? (
                <>
                  <Path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                  <Path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                  <Path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                  <Path d="m2 2 20 20" />
                </>
              ) : (
                <>
                  <Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                  <Circle cx={12} cy={12} r={3} />
                </>
              )}
            </Svg>
          </Pressable>
        </View>
        <View style={local.forgotRow}>
          <Link href="/forgot-password" asChild>
            <Pressable accessibilityRole="button" style={local.forgotBtn}>
              <Text style={[local.accentSm, { color: colors.primary }]}>Forgot password?</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      <AppButton onPress={handleLogin} disabled={loading || restoring} loading={loading || restoring}>
        <Text style={styles.buttonText}>Sign in</Text>
      </AppButton>
    </AuthScene>
  );
}

const local = StyleSheet.create({
  headingWrap: { alignItems: 'center', gap: 4 },
  sheetHeading: { fontFamily: 'LumenDisplay', fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  createLinkRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  mutedSm: { fontFamily: 'LumenBody', fontSize: 13 },
  accentSm: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: { flex: 1, fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  fieldGroup: { gap: 4 },
  monoLabel: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    gap: 10,
  },
  inputInner: { flex: 1, fontFamily: 'LumenBody', fontSize: 15, minHeight: 46 },
  eyeBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  forgotRow: { alignItems: 'flex-end' },
  forgotBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
});
