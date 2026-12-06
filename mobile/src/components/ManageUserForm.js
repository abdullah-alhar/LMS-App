import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import AppButton from './AppButton';
import AppTextInput from './AppTextInput';
import KeyboardForm from './KeyboardForm';
import { createUser, updateUser } from '../services/userService';
import getErrorMessage from '../utils/getErrorMessage';
import styles from '../styles';

const roles = [
  { value: 'student', label: 'Student' },
  { value: 'lecturer', label: 'Lecturer' },
  { value: 'admin', label: 'Admin' },
];

export default function ManageUserForm({ user, onCancel, onSaved }) {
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
      setSaving(false);
    }
  };

  return (
    <KeyboardForm contentContainerStyle={[styles.dashboardPage, { flex: 0, flexGrow: 1 }]}>
      <Text style={styles.sectionTitle}>{user ? 'Edit user' : 'Create user'}</Text>
      <Text style={styles.message}>Full name</Text>
      <AppTextInput
        placeholder="Full name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        editable={!saving}
      />
      <Text style={styles.message}>Email</Text>
      <AppTextInput
        placeholder="Email address"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!saving}
      />

      {user ? (
        <>
          <Text style={styles.message}>
            Role: {roles.find((option) => option.value === role)?.label ?? role}
          </Text>
          {role !== 'admin' ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.courseTitle}>Account active</Text>
                <Switch
                  accessibilityLabel="Account active"
                  value={isActive}
                  onValueChange={setIsActive}
                  disabled={saving}
                />
              </View>
              {!isActive ? (
                <Text style={styles.message}>This user cannot sign in while the account is inactive.</Text>
              ) : null}
            </>
          ) : null}
        </>
      ) : (
        <>
          <Text style={styles.message}>Password</Text>
          <AppTextInput
            accessibilityLabel="Password"
            placeholder="At least 6 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!saving}
          />
          <Text style={styles.message}>Account type</Text>
          <View style={styles.roleRow}>
            {roles.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: role === option.value, disabled: saving }}
                disabled={saving}
                onPress={() => setRole(option.value)}
                style={[styles.roleButton, role === option.value && styles.roleButtonSelected]}
              >
                <Text style={styles.roleButtonText}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
          {role === 'lecturer' ? (
            <Text style={styles.message}>This lecturer can sign in as soon as the account is created.</Text>
          ) : null}
        </>
      )}

      {error ? <Text accessibilityRole="alert" style={styles.message}>{error}</Text> : null}
      <AppButton loading={saving} onPress={handleSave}>
        <Text style={styles.buttonText}>{user ? 'Save changes' : 'Create user'}</Text>
      </AppButton>
      <Pressable accessibilityRole="button" disabled={saving} onPress={onCancel} style={styles.secondaryButton}>
        <Text style={styles.secondaryButtonText}>Cancel</Text>
      </Pressable>
    </KeyboardForm>
  );
}
