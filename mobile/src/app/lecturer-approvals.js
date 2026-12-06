import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import AppButton from '../components/AppButton';
import { approveLecturer, getPendingLecturers } from '../services/userService';
import styles from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

export default function LecturerApprovalsScreen() {
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [approvalError, setApprovalError] = useState('');
  const [message, setMessage] = useState('');

  const loadLecturers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setApprovalError('');
    setMessage('');
    try {
      const { data } = await getPendingLecturers();
      setLecturers(data);
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Could not load pending lecturers'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(loadLecturers, 0);
    return () => clearTimeout(timeout);
  }, [loadLecturers]);

  const handleApprove = async (lecturer) => {
    setApprovingId(lecturer._id);
    setApprovalError('');
    setMessage('');
    try {
      await approveLecturer(lecturer._id);
      setLecturers((current) => current.filter((item) => item._id !== lecturer._id));
      setMessage(`${lecturer.name} was approved.`);
    } catch (error) {
      setApprovalError(getErrorMessage(error, `Could not approve ${lecturer.name}`));
    } finally {
      setApprovingId('');
    }
  };

  return (
    <View style={styles.dashboardPage}>
      <Link href="/home" dismissTo asChild>
        <Pressable style={styles.textButton}>
          <Text style={styles.textButtonLabel}>‹ Back to home</Text>
        </Pressable>
      </Link>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Lecturer approvals</Text>
        <Pressable
          accessibilityRole="button"
          style={styles.textButton}
          onPress={loadLecturers}
          disabled={loading || Boolean(approvingId)}
        >
          <Text style={styles.textButtonLabel}>Refresh</Text>
        </Pressable>
      </View>

      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
      {approvalError ? <Text accessibilityRole="alert" style={styles.message}>{approvalError}</Text> : null}
      {loading ? (
        <ActivityIndicator accessibilityLabel="Loading pending lecturers" />
      ) : loadError ? (
        <Text accessibilityRole="alert" style={styles.message}>{loadError}</Text>
      ) : (
        <FlatList
          data={lecturers}
          keyExtractor={(lecturer) => lecturer._id}
          contentContainerStyle={styles.courseList}
          ListEmptyComponent={<Text style={styles.message}>No pending lecturer accounts.</Text>}
          renderItem={({ item: lecturer }) => (
            <View style={styles.courseCard}>
              <Text style={styles.courseTitle}>{lecturer.name}</Text>
              <Text style={styles.courseDescription}>{lecturer.email}</Text>
              <AppButton
                accessibilityLabel={`Approve ${lecturer.name}`}
                onPress={() => handleApprove(lecturer)}
                loading={approvingId === lecturer._id}
                disabled={Boolean(approvingId)}
              >
                <Text style={styles.buttonText}>Approve lecturer</Text>
              </AppButton>
            </View>
          )}
        />
      )}
    </View>
  );
}
