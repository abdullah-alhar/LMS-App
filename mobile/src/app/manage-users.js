import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import AppButton from '../components/AppButton';
import ManageUserForm from '../components/ManageUserForm';
import { getUser, getUsers } from '../services/userService';
import getErrorMessage from '../utils/getErrorMessage';
import styles from '../styles';

function accountStatus(user) {
  if (user.isActive === false) return 'Deactivated';
  if (user.isApproved === false) return 'Pending approval';
  return 'Active';
}

export default function ManageUsersScreen() {
  const [users, setUsers] = useState([]);
  const [editor, setEditor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setActionError('');
    try {
      const { data } = await getUsers();
      setUsers(data);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Could not load users'));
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

  const handleSaved = (user, { created }) => {
    setUsers((current) => created
      ? [user, ...current.filter((item) => item._id !== user._id)]
      : current.map((item) => item._id === user._id ? user : item));
    setMessage(created ? `Created ${user.name}.` : `Saved changes for ${user.name}.`);
    setEditor(null);
  };

  if (editor) {
    return (
      <ManageUserForm
        user={editor.user}
        onCancel={() => setEditor(null)}
        onSaved={handleSaved}
      />
    );
  }

  return (
    <View style={styles.dashboardPage}>
      <Link href="/home" dismissTo asChild>
        <Pressable accessibilityRole="button" style={styles.textButton}>
          <Text style={styles.textButtonLabel}>‹ Back to home</Text>
        </Pressable>
      </Link>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Manage users</Text>
      </View>
      {!loadError ? (
        <AppButton
          disabled={loading || Boolean(openingId)}
          onPress={() => {
            setMessage('');
            setActionError('');
            setEditor({});
          }}
        >
          <Text style={styles.buttonText}>Create user</Text>
        </AppButton>
      ) : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
      {actionError ? <Text accessibilityRole="alert" style={styles.message}>{actionError}</Text> : null}
      {loadError ? (
        <>
          <Text accessibilityRole="alert" style={styles.message}>{loadError}</Text>
          <AppButton onPress={loadUsers}><Text style={styles.buttonText}>Try again</Text></AppButton>
        </>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(user) => user._id}
          contentContainerStyle={styles.courseList}
          refreshing={loading}
          onRefresh={openingId ? undefined : loadUsers}
          ListEmptyComponent={!loading ? <Text style={styles.message}>No users found.</Text> : null}
          renderItem={({ item: user }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${user.name}, ${user.role}, ${accountStatus(user)}`}
              accessibilityState={{ busy: openingId === user._id }}
              disabled={loading || Boolean(openingId)}
              onPress={() => openUser(user._id)}
              style={styles.courseCard}
            >
              <Text style={styles.courseTitle}>{user.name}</Text>
              <Text style={styles.courseDescription}>{user.email}</Text>
              <Text style={styles.courseLecturer}>{user.role} · {accountStatus(user)}</Text>
              <Text style={styles.courseOpenLabel}>
                {openingId === user._id ? 'Opening…' : 'Edit user →'}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
