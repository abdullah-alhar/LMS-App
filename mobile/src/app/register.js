import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import AppButton from '../components/AppButton';
import AuthScene from '../components/AuthScene';
import { register } from '../services/authService';
import getErrorMessage from '../utils/getErrorMessage';
import { registerArt } from '../styles/lumenArtwork';
import { useLumenColors, useLumenStyles } from '../styles';

function RoleIcon({ role, color }) {
  if (role === 'student') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <Path d="M6 12v5c3 3 9 3 12 0v-5" />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2 3h20" />
      <Path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3" />
      <Path d="m7 21 5-5 5 5" />
    </Svg>
  );
}

export default function RegisterScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [role, setRole] = useState('student');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const hasLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const matches = password.length > 0 && password === confirmation;

  const handleRegister = async () => {
    setMessage('');
    if (!name.trim() || !email.trim() || !password) {
      setMessage('Enter your name, email, and password.');
      return;
    }
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmation) {
      setMessage('Passwords do not match.');
      return;
    }
    setLoading(true);

    try {
      await register({ name: name.trim(), email: email.trim(), password, role });
      router.replace(role === 'lecturer' ? '/pending-approval' : '/login');
    } catch (err) {
      setMessage(getErrorMessage(err, 'Could not create your account'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScene
      heroArt={registerArt}
      backHref="/login"
      backLabel="Sign in"
      heading={"Create your\n"}
      accentText="Lumen"
      headingAfter=" account."
      heroMinHeight={200}
      sheetOverlap
    >
      <View style={local.roleGrid}>
        {['student', 'lecturer'].map((option) => {
          const selected = role === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setRole(option)}
              style={[
                local.roleCard,
                {
                  borderColor: selected ? colors.action : colors.border,
                  borderWidth: selected ? 2 : 1,
                  backgroundColor: selected ? colors.softSurface : colors.surface,
                },
              ]}
            >
              <RoleIcon role={option} color={selected ? colors.primary : colors.mutedText} />
              <Text style={[local.roleLabel, { color: colors.text }]}>
                {option[0].toUpperCase() + option.slice(1)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {role === 'lecturer' ? (
        <Text style={[local.lecturerNote, { color: colors.primary }]}>
          Lecturer accounts need admin approval.
        </Text>
      ) : null}

      {message ? (
        <View
          accessibilityRole="alert"
          style={[local.alertBox, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}
        >
          <Text style={[local.alertText, { color: colors.text }]}>{message}</Text>
        </View>
      ) : null}

      <View style={local.fieldGroup}>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>FULL NAME</Text>
        <TextInput
          accessibilityLabel="Full name"
          placeholder="Nadia Perera"
          placeholderTextColor={colors.mutedText}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          style={[local.input, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder, color: colors.text }]}
        />
      </View>

      <View style={local.fieldGroup}>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>EMAIL</Text>
        <TextInput
          accessibilityLabel="Email"
          placeholder="nadia.perera@sliit.lk"
          placeholderTextColor={colors.mutedText}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[local.input, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder, color: colors.text }]}
        />
      </View>

      <View style={local.fieldGroup}>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>PASSWORD</Text>
        <View style={[local.pwShell, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder }]}>
          <TextInput
            accessibilityLabel="Password (at least 6 characters)"
            placeholder="Create a password"
            placeholderTextColor={colors.mutedText}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            style={[local.pwInput, { color: colors.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            onPress={() => setShowPassword((value) => !value)}
            style={local.eyeBtn}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
              <Circle cx={12} cy={12} r={3} />
            </Svg>
          </Pressable>
        </View>
      </View>

      <View style={local.fieldGroup}>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>CONFIRM PASSWORD</Text>
        <View style={[local.pwShell, { backgroundColor: colors.softSurface, borderColor: colors.inputBorder }]}>
          <TextInput
            accessibilityLabel="Confirm password"
            placeholder="Re-enter password"
            placeholderTextColor={colors.mutedText}
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry={!showConfirm}
            style={[local.pwInput, { color: colors.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            onPress={() => setShowConfirm((value) => !value)}
            style={local.eyeBtn}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
              <Circle cx={12} cy={12} r={3} />
            </Svg>
          </Pressable>
        </View>
      </View>

      <View style={local.reqGrid}>
        {[
          ['6+ characters', hasLen],
          ['1 uppercase', hasUpper],
          ['1 number', hasNum],
          ['Passwords match', matches],
        ].map(([label, met]) => (
          <View key={label} style={local.reqItem}>
            <View style={[local.reqDot, { backgroundColor: met ? colors.action : colors.border }]} />
            <Text style={[local.reqText, { color: met ? colors.primary : colors.mutedText }]}>{label}</Text>
          </View>
        ))}
      </View>

      <AppButton
        accessibilityLabel="Create account"
        onPress={handleRegister}
        disabled={loading}
        loading={loading}
      >
        <Text style={styles.buttonText}>
          Create account · {role === 'lecturer' ? 'Lecturer' : 'Student'}
        </Text>
      </AppButton>
    </AuthScene>
  );
}

const local = StyleSheet.create({
  roleGrid: { flexDirection: 'row', gap: 8 },
  roleCard: {
    flex: 1,
    minHeight: 48,
    borderRadius: 20,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  roleLabel: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  lecturerNote: { fontFamily: 'LumenBody', fontSize: 12, textAlign: 'center' },
  alertBox: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  alertText: { fontFamily: 'LumenBody', fontSize: 13 },
  fieldGroup: { gap: 4 },
  monoLabel: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  input: {
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: 'LumenBody',
    fontSize: 15,
  },
  pwShell: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 4,
  },
  pwInput: { flex: 1, fontFamily: 'LumenBody', fontSize: 15, minHeight: 44 },
  eyeBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  reqGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 6, columnGap: 12, paddingTop: 2 },
  reqItem: { width: '47%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  reqDot: { width: 8, height: 8, borderRadius: 4 },
  reqText: { fontFamily: 'LumenBody', fontSize: 12 },
});
