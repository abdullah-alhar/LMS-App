import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import AppButton from './AppButton';
import KeyboardForm from './KeyboardForm';
import { createUser, updateUser } from '../services/userService';
import getErrorMessage from '../utils/getErrorMessage';
import { useLumenColors, useLumenStyles } from '../styles';

const roles = [
  { value: 'student', label: 'Student' },
  { value: 'lecturer', label: 'Lecturer' },
  { value: 'admin', label: 'Admin' },
];

export default function ManageUserForm({ user, onCancel, onSaved }) {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(user?.role ?? 'student');
  const [isActive, setIsActive] = useState(user?.isActive !== false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    const profile = { name: name.trim(), email: email.trim() };
    if (!profile.name || !profile.email) {
      setError('Enter a name and email address.');
      return;
    }
    if (!user && password.length < 6) {
      setError('Enter a password with at least 6 characters.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const { data } = user
        ? await updateUser(user._id, role === 'admin' ? profile : { ...profile, isActive })
        : await createUser({ ...profile, password, role });
      onSaved(data, { created: !user });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the account'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardForm contentContainerStyle={local.form}>
      <Text style={[local.eyebrow, { color: colors.primary }]}>ADMIN · ACCOUNT</Text>
      <Text style={[local.title, { color: colors.text }]}>{user ? 'Edit user' : 'Create user'}</Text>

      <View style={local.field}>
        <Text style={[local.label, { color: colors.text }]}>Full name</Text>
        <TextInput
          accessibilityLabel="Full name"
          placeholder="e.g. Dr. Silva"
          placeholderTextColor={colors.mutedText}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          editable={!saving}
          style={[local.input, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
        />
      </View>

      <View style={local.field}>
        <Text style={[local.label, { color: colors.text }]}>Email</Text>
        <TextInput
          accessibilityLabel="Email"
          placeholder="silva@lumen.edu"
          placeholderTextColor={colors.mutedText}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!saving}
          style={[local.input, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
        />
      </View>

      {user ? (
        <View style={local.field}>
          <Text style={[local.monoNote, { color: colors.mutedText }]}>
            ROLE: {(roles.find((option) => option.value === role)?.label ?? role).toUpperCase()}
          </Text>
          {role !== 'admin' ? (
            <View style={local.switchRow}>
              <Text style={[local.label, { color: colors.text }]}>Account active</Text>
              <Switch
                accessibilityLabel="Account active"
                value={isActive}
                onValueChange={setIsActive}
                disabled={saving}
              />
            </View>
          ) : null}
          {!isActive ? (
            <Text style={[local.monoNote, { color: colors.danger }]}>
              This user cannot sign in while disabled.
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          <View style={local.field}>
            <Text style={[local.label, { color: colors.text }]}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              placeholder="At least 6 characters"
              placeholderTextColor={colors.mutedText}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!saving}
              style={[local.input, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
          </View>

          <View style={local.field}>
            <Text style={[local.label, { color: colors.text }]}>Role</Text>
            <View style={local.roleRow}>
              {roles.map((option) => {
                const selected = role === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected, disabled: saving }}
                    disabled={saving}
                    onPress={() => setRole(option.value)}
                    style={[
                      local.roleBtn,
                      {
                        backgroundColor: selected ? colors.action : colors.softSurface,
                        borderColor: selected ? colors.action : colors.border,
                      },
                    ]}
                  >
                    <Text style={[local.roleText, { color: selected ? colors.onAction : colors.text }]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {role === 'lecturer' ? (
              <Text style={[local.monoNote, { color: colors.primary }]}>
                Approved immediately · No admin approval needed
              </Text>
            ) : null}
          </View>
        </>
      )}

      {error ? <Text accessibilityRole="alert" style={[local.errText, { color: colors.danger }]}>{error}</Text> : null}

      <View style={local.btnRow}>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={onCancel}
          style={[local.cancelBtn, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
        >
          <Text style={[local.cancelText, { color: colors.text }]}>Cancel</Text>
        </Pressable>
        <AppButton loading={saving} onPress={handleSave} style={{ flex: 1, marginTop: 0 }}>
          <Text style={styles.buttonText}>{user ? 'Save' : 'Create'}</Text>
        </AppButton>
      </View>
    </KeyboardForm>
  );
}

const local = StyleSheet.create({
  form: { gap: 12, padding: 4 },
  eyebrow: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  title: { fontFamily: 'LumenDisplay', fontSize: 22 },
  field: { gap: 6 },
  label: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '600' },
  input: { minHeight: 44, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontFamily: 'LumenBody', fontSize: 15 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  roleRow: { flexDirection: 'row', gap: 6 },
  roleBtn: { flex: 1, minHeight: 44, borderRadius: 9999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  roleText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  monoNote: { fontFamily: 'LumenMono', fontSize: 11 },
  errText: { fontFamily: 'LumenBody', fontSize: 13 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  cancelBtn: { flex: 1, minHeight: 48, borderRadius: 9999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: 'LumenBody', fontSize: 14, fontWeight: '700' },
});
