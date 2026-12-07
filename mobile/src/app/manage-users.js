import { useCallback, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenShellHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import ManageUserForm from '../components/ManageUserForm';
import { getUser, getUsers, updateUser } from '../services/userService';
import getErrorMessage from '../utils/getErrorMessage';
import { useLumenColors } from '../styles';

function accountStatus(user) {
  if (user.isActive === false) return 'Disabled';
  if (user.isApproved === false) return 'Pending approval';
  return 'Active';
}

export default function ManageUsersScreen() {
  const colors = useLumenColors();
  const [users, setUsers] = useState([]);
  const [editor, setEditor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [openingId, setOpeningId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const hasLoadedRef = useRef(false);

  const loadUsers = useCallback(async () => {
    if (!hasLoadedRef.current) setLoading(true);
    setLoadError('');
    setActionError('');
    try {
      const { data } = await getUsers();
      setUsers(data);
      hasLoadedRef.current = true;
      setHasLoaded(true);
    } catch (err) {
      if (!hasLoadedRef.current) {
        setLoadError(getErrorMessage(err, 'Could not load users'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    loadUsers();
  }, [loadUsers]));

  const openUser = async (id) => {
    setOpeningId(id);
    setActionError('');
    setMessage('');
    try {
      const { data } = await getUser(id);
      setEditor({ user: data });
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not load this user'));
    } finally {
      setOpeningId(null);
    }
  };

  const toggleActive = async (user) => {
    setTogglingId(user._id);
    setActionError('');
    setMessage('');
    try {
      const nextActive = user.isActive === false;
      const { data } = await updateUser(user._id, { isActive: nextActive });
      setUsers((current) => current.map((item) => (item._id === user._id ? data : item)));
      setMessage(`${user.name} is now ${nextActive ? 'Active' : 'Disabled'}.`);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update user status'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaved = (user, { created }) => {
    setUsers((current) => (created
      ? [user, ...current.filter((item) => item._id !== user._id)]
      : current.map((item) => (item._id === user._id ? user : item))));
    setMessage(created ? `Created ${user.name}.` : `Saved changes for ${user.name}.`);
    setEditor(null);
  };

  const visible = users.filter((user) => (
    (filter === 'All' || user.role === (filter === 'Lecturers' ? 'lecturer' : 'student')) &&
    `${user.name} ${user.email}`.toLowerCase().includes(query.trim().toLowerCase())
  ));

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenShellHeader
          title="Users"
          right={
            <Pressable
              accessibilityRole="button"
              disabled={loading || Boolean(openingId)}
              onPress={() => {
                setMessage('');
                setActionError('');
                setEditor({});
              }}
              style={[local.createPill, { backgroundColor: colors.action }]}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 5v14" />
                <Path d="M5 12h14" />
              </Svg>
              <Text style={[local.createText, { color: colors.onAction }]}>Create user</Text>
            </Pressable>
          }
        />

        <View style={[local.searchBar, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx={11} cy={11} r={8} />
            <Path d="m21 21-4.3-4.3" />
          </Svg>
          <TextInput
            accessibilityLabel="Search users"
            placeholder="Search users"
            placeholderTextColor={colors.mutedText}
            value={query}
            onChangeText={setQuery}
            style={[local.searchInput, { color: colors.text }]}
          />
        </View>

        <View accessibilityRole="tablist" style={[local.filterBar, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          {['All', 'Lecturers', 'Students'].map((label) => {
            const selected = filter === label;
            return (
              <Pressable
                key={label}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setFilter(label)}
                style={[local.filterTab, selected && { backgroundColor: colors.action }]}
              >
                <Text style={[local.filterText, { color: selected ? colors.onAction : colors.mutedText }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {message ? (
          <View style={[local.banner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <Text accessibilityLiveRegion="polite" style={[local.bodySm, { color: colors.text }]}>{message}</Text>
          </View>
        ) : null}
        {actionError ? (
          <View style={[local.banner, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}>
            <Text accessibilityRole="alert" style={[local.bodySm, { color: colors.danger }]}>{actionError}</Text>
          </View>
        ) : null}

        {loadError ? (
          <ErrorState title="Users" message={loadError} onRetry={loadUsers} />
        ) : loading && !hasLoaded ? (
          <ContentSkeleton count={4} />
        ) : (
          <FlatList
            data={visible}
            keyExtractor={(user) => user._id}
            contentContainerStyle={local.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={[local.userCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.bodySm, { color: colors.mutedText }]}>No users found.</Text>
              </View>
            }
            renderItem={({ item: user }) => {
              const status = accountStatus(user);
              const isDisabled = user.isActive === false;
              const canToggle = user.role !== 'admin';
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${user.name}, ${user.role}, ${status}`}
                  disabled={Boolean(openingId)}
                  onPress={() => openUser(user._id)}
                  style={[local.userCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
                >
                  <View style={local.userInfo}>
                    <Text numberOfLines={1} style={[local.userName, { color: colors.text }]}>{user.name}</Text>
                    <Text numberOfLines={1} style={[local.monoSub, { color: colors.mutedText }]}>
                      {user.role[0].toUpperCase() + user.role.slice(1)} · {user.email}
                    </Text>
                    <Text style={[local.monoStatus, { color: isDisabled ? colors.danger : colors.primary }]}>
                      {openingId === user._id ? 'Opening…' : status}
                    </Text>
                  </View>
                  {canToggle ? (
                    <Pressable
                      accessibilityRole="button"
                      disabled={togglingId === user._id}
                      onPress={() => toggleActive(user)}
                      style={[local.toggleBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      <Text style={[local.toggleBtnText, { color: colors.text }]}>
                        {togglingId === user._id ? '…' : isDisabled ? 'Enable' : 'Disable'}
                      </Text>
                    </Pressable>
                  ) : null}
                </Pressable>
              );
            }}
          />
        )}
      </View>

      <Modal visible={Boolean(editor)} transparent animationType="fade" onRequestClose={() => setEditor(null)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {editor ? (
              <ManageUserForm
                user={editor.user}
                onCancel={() => setEditor(null)}
                onSaved={handleSaved}
              />
            ) : null}
          </View>
        </View>
      </Modal>

      <LumenNavigation role="admin" current="/manage-users" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  createPill: { minHeight: 44, paddingHorizontal: 14, borderRadius: 9999, flexDirection: 'row', alignItems: 'center', gap: 6 },
  createText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    borderWidth: 1,
    paddingHorizontal: 16,
    minHeight: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: 'LumenBody', fontSize: 15, minHeight: 42 },
  filterBar: { flexDirection: 'row', borderRadius: 9999, borderWidth: 1, padding: 4, gap: 4 },
  filterTab: { flex: 1, minHeight: 42, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  filterText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  banner: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  listContent: { gap: 10, paddingBottom: 112 },
  userCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  userInfo: { flex: 1, minWidth: 0, gap: 2 },
  userName: { fontFamily: 'LumenBody', fontSize: 15, fontWeight: '600' },
  monoSub: { fontFamily: 'LumenMono', fontSize: 11 },
  monoStatus: { fontFamily: 'LumenMono', fontSize: 11, marginTop: 2 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13 },
  toggleBtn: { minHeight: 42, paddingHorizontal: 14, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  toggleBtnText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(3, 20, 39, 0.55)', justifyContent: 'center', padding: 20 },
  modalSheet: { borderRadius: 24, borderWidth: 1, maxHeight: '90%', overflow: 'hidden', padding: 16 },
});
