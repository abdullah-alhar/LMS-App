import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import AppButton from '../components/AppButton';
import AppTextInput from '../components/AppTextInput';
import ErrorState from '../components/ErrorState';
import ImageUploadPicker from '../components/ImageUploadPicker';
import KeyboardForm from '../components/KeyboardForm';
import LoadingState from '../components/LoadingState';
import { changePassword, getCurrentUser, updateProfile } from '../services/authService';
import { clearSessionToken, saveSessionToken } from '../services/sessionStorage';
import getErrorMessage from '../utils/getErrorMessage';
import styles from '../styles';

function PhotoPreview({ uri }) {
  return uri ? <Image accessibilityLabel="Profile photo" source={{ uri }} style={profileStyles.photo} /> : null;
}

export default function ProfileScreen() {
  const [account, setAccount] = useState(null);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [saving, setSaving] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getCurrentUser().then(({ data }) => {
      if (!active) return;
      setAccount(data);
      setName(data.name);
    }).catch((error) => {
      if (active) setLoadError(getErrorMessage(error, 'Could not load your profile.'));
    });
    return () => { active = false; };
  }, [retry]);

  const saveProfile = async () => {
    if (!name.trim()) {
      setProfileMessage('Name is required.');
      return;
    }
    setProfileMessage('');
    setSaving('profile');
    try {
      const { data } = await updateProfile({ name: name.trim() }, photo);
      setAccount((previous) => ({ ...previous, ...data }));
      setName(data.name);
      setPhoto(null);
      setProfileMessage('Profile saved.');
    } catch (error) {
      setProfileMessage(getErrorMessage(error, 'Could not save your profile.'));
    } finally {
      setSaving(null);
    }
  };

  const savePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      setPasswordMessage('Enter your current password and a new password of at least 6 characters.');
      return;
    }
    if (newPassword !== confirmation) {
      setPasswordMessage('The new passwords do not match.');
      return;
    }
    setPasswordMessage('');
    setSaving('password');
    try {
      const { data } = await changePassword(currentPassword, newPassword);
      try {
        await saveSessionToken(data.token, account._id);
      } catch {
        await clearSessionToken().catch(() => {});
        router.replace('/');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
      setPasswordMessage('Password changed. Other sessions were signed out.');
    } catch (error) {
      setPasswordMessage(getErrorMessage(error, 'Could not change your password.'));
    } finally {
      setSaving(null);
    }
  };

  if (loadError) {
    return (
      <ErrorState title="My profile" message={loadError} onRetry={() => {
        setLoadError('');
        setRetry((attempt) => attempt + 1);
      }}>
        <Link href="/home" dismissTo style={styles.textButtonLabel}>Back to home</Link>
      </ErrorState>
    );
  }
  if (!account) return <LoadingState message="Loading your profile…" />;

  return (
    <KeyboardForm contentContainerStyle={styles.detailPage}>
      <Link href="/home" dismissTo style={styles.textButtonLabel}>‹ Back to home</Link>
      <Text accessibilityRole="header" style={styles.title}>My profile</Text>
      <View style={styles.courseCard}>
        <ImageUploadPicker
          asset={photo}
          currentUrl={account.avatar?.url}
          onChange={setPhoto}
          disabled={Boolean(saving)}
          Preview={PhotoPreview}
          chooseLabel="Choose profile photo"
          changeLabel="Change profile photo"
        />
        <Text style={styles.courseLecturer}>Account role: {account.role}</Text>
        <AppTextInput placeholder="Full name" value={name} onChangeText={setName} maxLength={100} editable={!saving} />
        <Text style={styles.courseLecturer}>Email address</Text>
        <AppTextInput accessibilityLabel="Email address (read-only)" value={account.email} editable={false} />
        <Text style={styles.courseLecturer}>You can’t change your email address from your profile.</Text>
        <AppButton onPress={saveProfile} disabled={Boolean(saving)} loading={saving === 'profile'}>
          <Text style={styles.buttonText}>Save profile</Text>
        </AppButton>
        {profileMessage ? <Text accessibilityLiveRegion="polite" style={styles.message}>{profileMessage}</Text> : null}
      </View>
      <View style={styles.courseCard}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Change password</Text>
        <AppTextInput placeholder="Current password" value={currentPassword} onChangeText={setCurrentPassword}
          autoComplete="current-password" secureTextEntry editable={!saving} />
        <AppTextInput placeholder="New password" value={newPassword} onChangeText={setNewPassword}
          autoComplete="new-password" secureTextEntry editable={!saving} />
        <AppTextInput placeholder="Confirm new password" value={confirmation} onChangeText={setConfirmation}
          autoComplete="new-password" secureTextEntry editable={!saving} />
        <AppButton onPress={savePassword} disabled={Boolean(saving)} loading={saving === 'password'}>
          <Text style={styles.buttonText}>Change password</Text>
        </AppButton>
        {passwordMessage ? <Text accessibilityLiveRegion="polite" style={styles.message}>{passwordMessage}</Text> : null}
      </View>
    </KeyboardForm>
  );
}

const profileStyles = StyleSheet.create({
  photo: { width: 96, height: 96, borderRadius: 48, alignSelf: 'center' },
});
