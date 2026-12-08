import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import AppButton from '../components/AppButton';
import AppTextInput from '../components/AppTextInput';
import AuthScene from '../components/AuthScene';
import { requestPasswordReset, resetPassword } from '../services/authService';
import getErrorMessage from '../utils/getErrorMessage';
import { forgotPasswordArt } from '../styles/lumenArtwork';
import { useLumenColors, useLumenStyles } from '../styles';

export default function ForgotPasswordScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const submit = async () => {
    setBusy(true);
    setMessage('');
    try {
      if (requested) {
        await resetPassword(code.trim(), password);
        router.replace('/login');
      } else {
        const { data } = await requestPasswordReset(email.trim());
        setMessage(data.message);
        setRequested(true);
      }
    } catch (error) {
      setMessage(getErrorMessage(error, 'Could not reset your password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScene
      heroArt={forgotPasswordArt}
      backHref="/login"
      backLabel="Back to Login"
      heading={"Recover access to your\n"}
      accentText="learning workspace"
      headingAfter="."
      heroMinHeight={252}
    >
      <View style={local.content}>
        <View style={local.titleWrap}>
          <Text accessibilityRole="header" style={[local.headline, { color: colors.text }]}>
            Reset your password
          </Text>
          <Text style={[local.desc, { color: colors.mutedText }]}>
            {requested
              ? 'Enter the reset code from your email and choose a new password.'
              : 'Enter the email linked to your Lumen account and we’ll send a reset code.'}
          </Text>
        </View>

        {message ? (
          <View
            accessibilityLiveRegion="polite"
            style={[local.feedbackBox, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder }]}
          >
            <Text style={[local.feedbackText, { color: colors.text }]}>{message}</Text>
          </View>
        ) : null}

        {requested ? (
          <View style={local.fieldGroup}>
            <Text style={[local.monoLabel, { color: colors.mutedText }]}>RESET CODE</Text>
            <AppTextInput
              placeholder="Code from your email"
              value={code}
              onChangeText={setCode}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={[local.monoLabel, { color: colors.mutedText }]}>NEW PASSWORD</Text>
            <AppTextInput
              placeholder="New password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />
          </View>
        ) : (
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
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={[local.inputInner, { color: colors.text }]}
              />
            </View>
          </View>
        )}

        <AppButton
          onPress={submit}
          loading={busy}
          disabled={requested ? !code.trim() || !password : !email.trim()}
        >
          <Text style={styles.buttonText}>{requested ? 'Reset password' : 'Send reset code'}</Text>
        </AppButton>

        {requested ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setRequested(false);
              setMessage('');
            }}
            style={[styles.secondaryAction, { borderColor: colors.border }]}
          >
            <Text style={styles.secondaryButtonText}>Request another code</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={local.footer}>
        <Link href="/login" dismissTo asChild>
          <Pressable accessibilityRole="button" style={local.footerBtn}>
            <Text style={[local.mutedSm, { color: colors.mutedText }]}>Remembered it? </Text>
            <Text style={[local.accentSm, { color: colors.primary }]}>Sign in</Text>
          </Pressable>
        </Link>
      </View>
    </AuthScene>
  );
}

const local = StyleSheet.create({
  content: { flex: 1, gap: 14 },
  titleWrap: { gap: 4 },
  headline: { fontFamily: 'LumenDisplay', fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  desc: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  feedbackBox: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  feedbackText: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  fieldGroup: { gap: 6 },
  monoLabel: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    gap: 10,
  },
  inputInner: { flex: 1, fontFamily: 'LumenBody', fontSize: 15, minHeight: 46 },
  footer: { alignItems: 'center', paddingTop: 8 },
  footerBtn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  mutedSm: { fontFamily: 'LumenBody', fontSize: 13 },
  accentSm: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
});
