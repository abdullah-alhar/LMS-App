import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenShellHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import { getCurrentUser } from '../services/authService';
import { getMyTasks } from '../services/assignmentService';
import { useLumenColors } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

function formatTimeLeft(dueDate, now) {
  const diff = Date.parse(dueDate) - now;
  if (diff <= 0) return 'Closed';
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h left`;
  const mins = Math.max(1, Math.floor((diff % 3600000) / 60000));
  return hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
}

export default function TasksScreen() {
  const colors = useLumenColors();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  const load = useCallback(async () => {
    setError('');
    if (!hasLoadedRef.current) setLoading(true);
    try {
      const [account, tasks] = await Promise.all([getCurrentUser(), getMyTasks()]);
      setData({ role: account.data.role, tasks: tasks.data, now: Date.now() });
      hasLoadedRef.current = true;
    } catch (err) {
      if (!hasLoadedRef.current) {
        setError(getErrorMessage(err, 'Could not load tasks.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const role = data?.role || 'student';

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenShellHeader title="Tasks" />

        {error ? (
          <ErrorState message={error} onRetry={load}>
            <Link href="/home" dismissTo>Back to home</Link>
          </ErrorState>
        ) : loading && !data ? (
          <ContentSkeleton count={3} />
        ) : (
          <FlatList
            data={data?.tasks || []}
            keyExtractor={(task) => task._id}
            contentContainerStyle={local.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={[local.emptyCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <View style={[local.emptyIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M9 11l3 3L22 4" />
                    <Path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </Svg>
                </View>
                <Text style={[local.emptyTitle, { color: colors.text }]}>No active assignment</Text>
                <Text style={[local.emptySub, { color: colors.mutedText }]}>
                  Assignments appear here only after your lecturer publishes one.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const closed = Date.parse(item.dueDate) < data.now;
              const statusText = item.submitted ? 'Submitted' : formatTimeLeft(item.dueDate, data.now);
              return (
                <Link
                  href={{
                    pathname: '/course-assignments/[courseId]',
                    params: { courseId: item.course._id, assignmentId: item._id },
                  }}
                  asChild
                >
                  <Pressable
                    accessibilityRole="button"
                    style={StyleSheet.flatten([local.taskCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
                  >
                    <View style={local.cardTop}>
                      <View style={local.cardText}>
                        <Text style={[local.monoCode, { color: colors.primary }]}>
                          {item.course.code} · {item.course.title}
                        </Text>
                        <Text style={[local.cardTitle, { color: colors.text }]}>{item.title}</Text>
                        <Text style={[local.bodySm, { color: colors.mutedText }]}>
                          Due {new Date(item.dueDate).toLocaleString()}
                        </Text>
                      </View>
                      <View style={[local.badge, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
                        <Text
                          style={[
                            local.badgeText,
                            { color: item.submitted ? colors.success : closed ? colors.mutedText : colors.primary },
                          ]}
                        >
                          {statusText}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                </Link>
              );
            }}
          />
        )}
      </View>
      <LumenNavigation role={role} current="/tasks" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  listContent: { gap: 12, paddingBottom: 112 },
  taskCard: { borderRadius: 24, borderWidth: 1, padding: 16 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cardText: { flex: 1, minWidth: 0, gap: 4 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13 },
  badge: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { fontFamily: 'LumenMono', fontSize: 11 },
  emptyCard: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 54, height: 54, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: 'LumenDisplay', fontSize: 20, textAlign: 'center' },
  emptySub: { fontFamily: 'LumenBody', fontSize: 14, textAlign: 'center' },
});
