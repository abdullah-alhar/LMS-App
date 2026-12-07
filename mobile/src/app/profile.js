import { useCallback, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import AppButton from '../components/AppButton';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenShellHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import { changePassword, getCurrentUser, updateProfile } from '../services/authService';
import { clearSessionToken, saveSessionToken } from '../services/sessionStorage';
import { useLumenColors, useLumenStyles } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

export default function ProfileScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [account, setAccount] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [feedback, setFeedback] = useState('');
  const [modalError, setModalError] = useState('');
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [saving, setSaving] = useState(null);
  const [loadError, setLoadError] = useState('');
  const hasLoadedRef = useRef(false);

  const loadProfile = useCallback(async () => {
    setLoadError('');
    try {
      const { data } = await getCurrentUser();
      setAccount(data);
      setNameInput(data.name || '');
      hasLoadedRef.current = true;
    } catch (error) {
      if (error.response?.status === 401) {
        await clearSessionToken().catch(() => {});
        router.replace('/login');
        return;
      }
      if (!hasLoadedRef.current) {
        setLoadError(getErrorMessage(error, 'Could not load your profile.'));
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    loadProfile();
  }, [loadProfile]));

  const choosePhoto = async (camera) => {
    if (!account) return;
    setPickingPhoto(true);
    setFeedback('');
    try {
      const options = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 };
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setFeedback('Allow camera access in your device settings to take a photo.');
        return;
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      const extension = (asset.fileName || asset.uri).split('.').pop().toLowerCase();
      const mimeType = asset.mimeType || { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[extension];
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || asset.fileSize > 10 * 1024 * 1024) {
        setFeedback('Choose a JPEG, PNG, or WebP photo up to 10 MB.');
        return;
      }
      setSaving('photo');
      const file = { ...asset, mimeType, name: asset.fileName || `profile.${mimeType.split('/')[1]}` };
      const { data } = await updateProfile({ name: account.name }, file);
      setAccount((previous) => ({ ...previous, ...data }));
      setFeedback('Profile photo updated.');
    } catch (error) {
      setFeedback(getErrorMessage(error, 'Could not update your profile photo.'));
    } finally {
      setSaving(null);
      setPickingPhoto(false);
    }
  };

  const saveName = async () => {
    if (!nameInput.trim()) {
      setModalError('Update failed: name cannot be empty.');
      return;
    }
    setModalError('');
    setSaving('name');
    try {
      const { data } = await updateProfile({ name: nameInput.trim() }, null);
      setAccount((previous) => ({ ...previous, ...data }));
      setNameInput(data.name);
      setNameModalOpen(false);
      setFeedback('Name updated successfully.');
    } catch (error) {
      setModalError(getErrorMessage(error, 'Could not update your name.'));
    } finally {
      setSaving(null);
    }
  };

  const savePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      setModalError('Enter your current password and at least 6 characters.');
      return;
    }
    if (newPassword !== confirmation) {
      setModalError('The new passwords do not match.');
      return;
    }
    setModalError('');
    setSaving('password');
    try {
      const { data } = await changePassword(currentPassword, newPassword);
      try {
        await saveSessionToken(data.token, account._id);
      } catch {
        await clearSessionToken().catch(() => {});
        router.replace('/login');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
      setPwModalOpen(false);
      setFeedback('Password updated. Other sessions were signed out.');
    } catch (error) {
      setModalError(getErrorMessage(error, 'Could not change your password.'));
    } finally {
      setSaving(null);
    }
  };

  const handleLogout = async () => {
    await clearSessionToken().catch(() => {});
    router.replace('/login');
  };

  const role = account?.role || 'student';

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <ScrollView contentContainerStyle={local.scrollContent} showsVerticalScrollIndicator={false}>
        <LumenShellHeader title="Profile" />

        {feedback ? (
          <View
            accessibilityLiveRegion="polite"
            style={[local.feedbackBanner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
          >
            <Text style={[local.feedbackText, { color: colors.text }]}>{feedback}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
              onPress={() => setFeedback('')}
              style={local.dismissBtn}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M18 6 6 18" />
                <Path d="m6 6 12 12" />
              </Svg>
            </Pressable>
          </View>
        ) : null}

        {loadError ? (
          <ErrorState title="Profile" message={loadError} onRetry={loadProfile} />
        ) : !account ? (
          <ContentSkeleton profile count={2} />
        ) : (
          <View style={local.stack}>
            {/* Account Holder Card */}
            <View style={[local.holderCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              <View style={local.avatarWrap}>
                {account.avatar?.url ? (
                  <Image
                    accessibilityLabel={`${account.name} profile photo`}
                    source={{ uri: account.avatar.url }}
                    style={[local.avatar, { borderColor: colors.border }]}
                  />
                ) : (
                  <View style={[local.avatar, local.avatarFallback, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
                    <Text style={[local.avatarInitial, { color: colors.primary }]}>
                      {account.name?.trim().slice(0, 1).toUpperCase() || 'L'}
                    </Text>
                  </View>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Update profile photo"
                  disabled={Boolean(saving) || pickingPhoto}
                  onPress={() => choosePhoto(false)}
                  style={[local.cameraBadge, { backgroundColor: colors.action }]}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <Circle cx={12} cy={13} r={3} />
                  </Svg>
                </Pressable>
              </View>

              <View style={local.nameBlock}>
                <Text style={[local.holderName, { color: colors.text }]}>{account.name}</Text>
                <Text style={[local.holderEmail, { color: colors.mutedText }]}>{account.email}</Text>
              </View>

              <View style={local.photoRow}>
                <Pressable
                  accessibilityRole="button"
                  disabled={Boolean(saving) || pickingPhoto}
                  onPress={() => choosePhoto(true)}
                  style={[local.photoPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <Circle cx={12} cy={13} r={3} />
                  </Svg>
                  <Text style={[local.photoPillText, { color: colors.text }]}>
                    {saving === 'photo' ? 'Saving…' : 'Camera'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  disabled={Boolean(saving) || pickingPhoto}
                  onPress={() => choosePhoto(false)}
                  style={[local.photoPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <Rect width={18} height={18} x={3} y={3} rx={2} ry={2} />
                    <Circle cx={9} cy={9} r={2} />
                    <Path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                  </Svg>
                  <Text style={[local.photoPillText, { color: colors.text }]}>Gallery</Text>
                </Pressable>
              </View>
            </View>

            {/* Account Actions */}
            <View style={[local.actionsCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setNameInput(account.name || '');
                  setModalError('');
                  setNameModalOpen(true);
                }}
                style={local.actionItem}
              >
                <View style={local.actionLeft}>
                  <View style={[local.iconBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </Svg>
                  </View>
                  <View style={local.actionCopy}>
                    <Text style={[local.actionTitle, { color: colors.text }]}>Edit name</Text>
                    <Text style={[local.actionSub, { color: colors.mutedText }]}>{account.name}</Text>
                  </View>
                </View>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="m9 18 6-6-6-6" />
                </Svg>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmation('');
                  setModalError('');
                  setPwModalOpen(true);
                }}
                style={[local.actionItem, local.rowBorder, { borderTopColor: colors.divider }]}
              >
                <View style={local.actionLeft}>
                  <View style={[local.iconBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                      <Rect width={18} height={11} x={3} y={11} rx={2} ry={2} />
                      <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </Svg>
                  </View>
                  <View style={local.actionCopy}>
                    <Text style={[local.actionTitle, { color: colors.text }]}>Change password</Text>
                    <Text style={[local.actionSub, { color: colors.mutedText }]}>Update account password</Text>
                  </View>
                </View>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="m9 18 6-6-6-6" />
                </Svg>
              </Pressable>

              <Link href="/downloads" asChild>
                <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.actionItem, local.rowBorder, { borderTopColor: colors.divider }])}>
                  <View style={local.actionLeft}>
                    <View style={[local.iconBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <Polyline points="7 10 12 15 17 10" />
                        <Line x1={12} x2={12} y1={15} y2={3} />
                      </Svg>
                    </View>
                    <View style={local.actionCopy}>
                      <Text style={[local.actionTitle, { color: colors.text }]}>Downloads</Text>
                      <Text style={[local.actionSub, { color: colors.mutedText }]}>Saved course documents</Text>
                    </View>
                  </View>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="m9 18 6-6-6-6" />
                  </Svg>
                </Pressable>
              </Link>
            </View>

            {/* Log out */}
            <Pressable
              accessibilityRole="button"
              onPress={handleLogout}
              style={[local.logoutBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <Polyline points="16 17 21 12 16 7" />
                <Line x1={21} x2={9} y1={12} y2={12} />
              </Svg>
              <Text style={[local.logoutText, { color: colors.text }]}>Log out</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Edit Name Modal */}
      <Modal visible={nameModalOpen} transparent animationType="fade" onRequestClose={() => setNameModalOpen(false)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[local.modalTitle, { color: colors.text }]}>Edit name</Text>
            <TextInput
              accessibilityLabel="Full name"
              placeholder="Full name"
              placeholderTextColor={colors.mutedText}
              value={nameInput}
              onChangeText={setNameInput}
              maxLength={100}
              editable={!saving}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            {modalError ? <Text style={[local.modalErr, { color: colors.danger }]}>{modalError}</Text> : null}
            <View style={local.modalBtns}>
              <Pressable
                accessibilityRole="button"
                disabled={Boolean(saving)}
                onPress={() => setNameModalOpen(false)}
                style={[local.modalCancel, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
              >
                <Text style={[local.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <AppButton onPress={saveName} loading={saving === 'name'} style={{ flex: 1, marginTop: 0 }}>
                <Text style={styles.buttonText}>Save</Text>
              </AppButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={pwModalOpen} transparent animationType="fade" onRequestClose={() => setPwModalOpen(false)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[local.modalTitle, { color: colors.text }]}>Change password</Text>
            <TextInput
              accessibilityLabel="Current password"
              placeholder="Current password"
              placeholderTextColor={colors.mutedText}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              editable={!saving}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            <TextInput
              accessibilityLabel="New password"
              placeholder="New password (min 6 chars)"
              placeholderTextColor={colors.mutedText}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              editable={!saving}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            <TextInput
              accessibilityLabel="Confirm new password"
              placeholder="Confirm new password"
              placeholderTextColor={colors.mutedText}
              value={confirmation}
              onChangeText={setConfirmation}
              secureTextEntry
              editable={!saving}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            {modalError ? <Text style={[local.modalErr, { color: colors.danger }]}>{modalError}</Text> : null}
            <View style={local.modalBtns}>
              <Pressable
                accessibilityRole="button"
                disabled={Boolean(saving)}
                onPress={() => setPwModalOpen(false)}
                style={[local.modalCancel, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
              >
                <Text style={[local.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <AppButton onPress={savePassword} loading={saving === 'password'} style={{ flex: 1, marginTop: 0 }}>
                <Text style={styles.buttonText}>Update</Text>
              </AppButton>
            </View>
          </View>
        </View>
      </Modal>

      <LumenNavigation role={role} current="/profile" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 108, gap: 14 },
  feedbackBanner: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  feedbackText: { flex: 1, fontFamily: 'LumenBody', fontSize: 13 },
  dismissBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  stack: { gap: 14 },
  holderCard: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 14 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 1 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: 'LumenDisplay', fontSize: 34 },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBlock: { alignItems: 'center', gap: 2 },
  holderName: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26, letterSpacing: -0.45 },
  holderEmail: { fontFamily: 'LumenBody', fontSize: 13 },
  photoRow: { flexDirection: 'row', gap: 8, width: '100%', paddingTop: 2 },
  photoPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoPillText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  actionsCard: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  actionItem: {
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowBorder: { borderTopWidth: 1 },
  actionLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 },
  iconBox: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actionCopy: { flex: 1, minWidth: 0 },
  actionTitle: { fontFamily: 'LumenBody', fontSize: 15, fontWeight: '500' },
  actionSub: { fontFamily: 'LumenBody', fontSize: 13 },
  logoutBtn: {
    minHeight: 48,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontFamily: 'LumenDisplay', fontSize: 17 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 20, 39, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', maxWidth: 350, borderRadius: 24, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontFamily: 'LumenDisplay', fontSize: 17 },
  modalInput: { minHeight: 46, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontFamily: 'LumenBody', fontSize: 15 },
  modalErr: { fontFamily: 'LumenBody', fontSize: 13 },
  modalBtns: { flexDirection: 'row', gap: 8, marginTop: 4 },
  modalCancel: { flex: 1, minHeight: 44, borderRadius: 9999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  modalCancelText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
});
