import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenShellHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import CourseMaterialsSection from '../features/courses/components/CourseMaterialsSection';
import { getCurrentUser } from '../services/authService';
import { getCourses } from '../services/courseService';
import { useLumenColors } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

export default function LecturerMaterialsScreen() {
  const colors = useLumenColors();
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');
  const hasLoadedRef = useRef(false);

  const load = useCallback(async () => {
    setError('');
    if (!hasLoadedRef.current) setLoading(true);
    try {
      const [{ data: account }, { data: allCourses }] = await Promise.all([getCurrentUser(), getCourses()]);
      const mine = account.role === 'admin'
        ? allCourses
        : allCourses.filter((c) => c.lecturer?._id === account._id);
      setUser(account);
      setCourses(mine);
      setSelectedId((prev) => (prev && mine.some((c) => c._id === prev) ? prev : mine[0]?._id || ''));
      hasLoadedRef.current = true;
      setHasLoaded(true);
    } catch (err) {
      if (!hasLoadedRef.current) {
        setError(getErrorMessage(err, 'Could not load course materials.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const selectedCourse = courses.find((c) => c._id === selectedId) || courses[0];

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <ScrollView contentContainerStyle={local.scrollContent} showsVerticalScrollIndicator={false}>
        <LumenShellHeader
          title="Materials"
          right={
            <Link href="/create-course" asChild>
              <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.createPill, { backgroundColor: colors.action }])}>
                <Text style={[local.createText, { color: colors.onAction }]}>+ Course</Text>
              </Pressable>
            </Link>
          }
        />

        {error ? (
          <ErrorState title="Materials" message={error} onRetry={load} />
        ) : loading && !hasLoaded ? (
          <ContentSkeleton count={3} />
        ) : !selectedCourse ? (
          <View style={[local.emptyCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <Text style={[local.emptyTitle, { color: colors.text }]}>No courses yet</Text>
            <Text style={[local.emptySub, { color: colors.mutedText }]}>
              Create a course first to upload PDFs, slides, videos, and links.
            </Text>
            <Link href="/create-course" asChild>
              <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.createPill, { backgroundColor: colors.action }])}>
                <Text style={[local.createText, { color: colors.onAction }]}>Create course</Text>
              </Pressable>
            </Link>
          </View>
        ) : (
          <View style={local.stack}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={local.courseChips}>
              {courses.map((course) => {
                const active = course._id === selectedCourse._id;
                return (
                  <Pressable
                    key={course._id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedId(course._id)}
                    style={[
                      local.chip,
                      {
                        backgroundColor: active ? colors.action : colors.glass,
                        borderColor: active ? colors.action : colors.glassBorder,
                      },
                    ]}
                  >
                    <Text style={[local.chipMono, { color: active ? colors.onAction : colors.primary }]}>
                      {course.code}
                    </Text>
                    <Text style={[local.chipTitle, { color: active ? colors.onAction : colors.text }]}>
                      {course.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <CourseMaterialsSection courseId={selectedCourse._id} isManager />
          </View>
        )}
      </ScrollView>
      <LumenNavigation role={user?.role || 'lecturer'} current="/materials" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 108, gap: 14 },
  createPill: { minHeight: 44, paddingHorizontal: 14, borderRadius: 9999, justifyContent: 'center' },
  createText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  stack: { gap: 12 },
  courseChips: { gap: 8, paddingVertical: 2 },
  chip: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 14, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipMono: { fontFamily: 'LumenMono', fontSize: 11 },
  chipTitle: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '600' },
  emptyCard: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 10 },
  emptyTitle: { fontFamily: 'LumenDisplay', fontSize: 18 },
  emptySub: { fontFamily: 'LumenBody', fontSize: 13, textAlign: 'center' },
});
