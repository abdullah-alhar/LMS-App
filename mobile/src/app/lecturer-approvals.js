import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import AppButton from '../components/AppButton';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import { approveLecturer, getPendingLecturers } from '../services/userService';
import { useLumenColors, useLumenStyles } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

export default function LecturerApprovalsScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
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
    const timer = setTimeout(() => loadLecturers(), 0);
    return () => clearTimeout(timer);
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
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader
          eyebrow="Admin · Queue"
          title="Lecturer approvals"
          backHref="/home"
          backLabel="Back to home"
          right={
            <Pressable
              accessibilityRole="button"
              onPress={loadLecturers}
              disabled={loading || Boolean(approvingId)}
              style={[local.refreshPill, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
            >
              <Text style={[local.refreshText, { color: colors.primary }]}>Refresh</Text>
            </Pressable>
          }
        />

        {message ? (
          <View style={[local.banner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <Text accessibilityLiveRegion="polite" style={[local.bodySm, { color: colors.text }]}>{message}</Text>
          </View>
        ) : null}
        {approvalError ? (
          <View style={[local.banner, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}>
            <Text accessibilityRole="alert" style={[local.bodySm, { color: colors.danger }]}>{approvalError}</Text>
          </View>
        ) : null}

        {loading ? (
          <ContentSkeleton count={3} />
        ) : loadError ? (
          <ErrorState title="Lecturer approvals" message={loadError} onRetry={loadLecturers} />
        ) : (
          <FlatList
            data={lecturers}
            keyExtractor={(lecturer) => lecturer._id}
            contentContainerStyle={local.listContent}
            ListEmptyComponent={
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.bodySm, { color: colors.mutedText, textAlign: 'center' }]}>
                  No pending lecturer accounts.
                </Text>
              </View>
            }
            renderItem={({ item: lecturer }) => (
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.cardTitle, { color: colors.text }]}>{lecturer.name}</Text>
                <Text style={[local.monoSub, { color: colors.mutedText }]}>{lecturer.email}</Text>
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
      <LumenNavigation role="admin" current="/manage-users" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  refreshPill: { minHeight: 40, paddingHorizontal: 12, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  refreshText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  banner: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  listContent: { gap: 10, paddingBottom: 112 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17 },
  monoSub: { fontFamily: 'LumenMono', fontSize: 12 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13 },
});
