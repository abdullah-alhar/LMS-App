import { useCallback, useRef, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenShellHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import { getCurrentUser } from '../services/authService';
import { getCourses, getMyCourses } from '../services/courseService';
import { courseCoverSource } from '../styles/lumenArtwork';
import { useLumenColors } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

export default function BrowseCoursesScreen() {
  const colors = useLumenColors();
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  const load = useCallback(async () => {
    setError('');
    if (!hasLoadedRef.current) setLoading(true);
    try {
      const [{ data: account }, { data: courses }] = await Promise.all([getCurrentUser(), getCourses()]);
      const owned = account.role === 'lecturer'
        ? courses.filter((course) => course.lecturer?._id === account._id)
        : courses;
      const enrolledIds = account.role === 'student'
        ? new Set((await getMyCourses()).data.map((course) => course._id))
        : new Set();
      setCatalog({
        role: account.role,
        avatarUrl: account.avatar?.url,
        courses: owned,
        enrolledIds,
        recentSince: Date.now() - 30 * 86400000,
      });
      hasLoadedRef.current = true;
    } catch (err) {
      if (!hasLoadedRef.current) {
        setError(getErrorMessage(err, 'Could not load courses.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const role = catalog?.role || 'student';
  const heading = { admin: 'All courses', lecturer: 'My courses', student: 'Browse courses' }[role];
  const filters = role === 'student'
    ? ['All', 'My courses', 'Available']
    : role === 'admin'
      ? ['All', 'Active', 'Recent']
      : [];

  const headerRight = role === 'student' ? (
    <Link href="/profile" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="My profile"
        style={StyleSheet.flatten([local.avatarBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
      >
        {catalog?.avatarUrl ? (
          <Image source={{ uri: catalog.avatarUrl }} style={local.avatarImg} />
        ) : (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <Circle cx={12} cy={7} r={4} />
          </Svg>
        )}
      </Pressable>
    </Link>
  ) : (
    <Link href="/create-course" asChild>
      <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.createPill, { backgroundColor: colors.action }])}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 5v14" />
          <Path d="M5 12h14" />
        </Svg>
        <Text style={[local.createPillText, { color: colors.onAction }]}>Create course</Text>
      </Pressable>
    </Link>
  );

  const courses = catalog?.courses || [];
  const enrolledIds = catalog?.enrolledIds || new Set();
  const recentSince = catalog?.recentSince || 0;
  const search = query.trim().toLowerCase();
  const visible = courses.filter((course) => {
    if (search && !`${course.title} ${course.code} ${course.lecturer?.name || ''}`.toLowerCase().includes(search)) return false;
    if (filter === 'My courses') return enrolledIds.has(course._id);
    if (filter === 'Available') return !enrolledIds.has(course._id);
    if (filter === 'Active') return Boolean(course.lecturer && course.lecturer.isActive !== false && course.lecturer.isApproved !== false);
    if (filter === 'Recent') return Date.parse(course.createdAt) >= recentSince;
    return true;
  });

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenShellHeader title={heading} right={headerRight} />

        {error ? (
          <ErrorState title={heading} message={error} onRetry={load} />
        ) : loading && !catalog ? (
          <ContentSkeleton count={3} />
        ) : (
          <>
            {role !== 'lecturer' ? (
              <View style={local.controls}>
                <View style={[local.searchBar, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <Circle cx={11} cy={11} r={8} />
                    <Path d="m21 21-4.3-4.3" />
                  </Svg>
                  <TextInput
                    accessibilityLabel="Search courses by title, code, or lecturer"
                    placeholder="Search title, code, or lecturer"
                    placeholderTextColor={colors.mutedText}
                    value={query}
                    onChangeText={setQuery}
                    style={[local.searchInput, { color: colors.text }]}
                  />
                </View>

                <View accessibilityRole="tablist" style={local.filterRow}>
                  {filters.map((label) => {
                    const selected = label === filter;
                    return (
                      <Pressable
                        key={label}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        onPress={() => setFilter(label)}
                        style={[
                          local.filterChip,
                          {
                            backgroundColor: selected ? colors.action : colors.glass,
                            borderColor: selected ? colors.action : colors.glassBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            local.filterText,
                            {
                              color: selected ? colors.onAction : colors.mutedText,
                              fontWeight: selected ? '700' : '500',
                            },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <FlatList
              data={visible}
              keyExtractor={(course) => course._id}
              contentContainerStyle={local.listContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                role === 'lecturer' && courses.length === 0 ? (
                  <View style={[local.emptyCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                    <View style={[local.emptyIconBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                      </Svg>
                    </View>
                    <Text style={[local.emptyTitle, { color: colors.text }]}>No courses yet</Text>
                    <Text style={[local.emptySub, { color: colors.mutedText }]}>Courses will appear here after creation</Text>
                    <Link href="/create-course" asChild>
                      <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.createPill, { backgroundColor: colors.action }])}>
                        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <Path d="M12 5v14" />
                          <Path d="M5 12h14" />
                        </Svg>
                        <Text style={[local.createPillText, { color: colors.onAction }]}>Create course</Text>
                      </Pressable>
                    </Link>
                  </View>
                ) : (
                  <View style={[local.emptyCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                    <View style={[local.emptyRoundIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                        <Circle cx={11} cy={11} r={8} />
                        <Path d="m21 21-4.3-4.3" />
                      </Svg>
                    </View>
                    <Text style={[local.emptyTitle, { color: colors.text }]}>
                      {courses.length ? 'No courses match your search' : 'No courses yet'}
                    </Text>
                    {courses.length ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => { setQuery(''); setFilter('All'); }}
                        style={[local.clearBtn, { backgroundColor: colors.action }]}
                      >
                        <Text style={[local.clearBtnText, { color: colors.onAction }]}>Clear filters</Text>
                      </Pressable>
                    ) : null}
                  </View>
                )
              }
              renderItem={({ item: course, index }) => {
                if (role === 'lecturer') {
                  return (
                    <Link href={`/course/${course._id}`} asChild>
                      <Pressable
                        accessibilityRole="button"
                        style={StyleSheet.flatten([local.lecCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
                      >
                        <View style={local.lecBanner}>
                          <Image source={courseCoverSource(course, index)} style={local.thumbImg} resizeMode="cover" />
                          <View style={local.lecBannerGrad} pointerEvents="none" />
                          <View style={local.lecCodeBadge}>
                            <Text style={local.lecCodeText}>{course.code}</Text>
                          </View>
                        </View>
                        <View style={local.lecFooter}>
                          <View style={local.cardTextCol}>
                            <Text numberOfLines={1} style={[local.cardTitle, { color: colors.text }]}>{course.title}</Text>
                            <Text style={[local.monoSub, { color: colors.mutedText }]}>
                              {course.semester || 'Semester 1'} ·{' '}
                              <Text style={{ color: colors.primary }}>{course.studentCount ?? 0} students</Text>
                            </Text>
                          </View>
                          <View style={[local.chevronCircle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="m9 18 6-6-6-6" />
                            </Svg>
                          </View>
                        </View>
                      </Pressable>
                    </Link>
                  );
                }

                const isEnrolled = enrolledIds.has(course._id);
                return (
                  <View style={[local.courseCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                    <Link href={`/course/${course._id}`} asChild>
                      <Pressable accessibilityRole="button" style={local.thumbSmallWrap}>
                        <Image source={courseCoverSource(course, index)} style={local.thumbImg} resizeMode="cover" />
                      </Pressable>
                    </Link>
                    <View style={local.cardRow}>
                      <Link href={`/course/${course._id}`} asChild>
                        <Pressable accessibilityRole="button" style={local.cardTextCol}>
                          <Text style={[local.monoCode, { color: colors.primary }]}>{course.code}</Text>
                          <Text numberOfLines={1} style={[local.cardTitle, { color: colors.text }]}>{course.title}</Text>
                          <Text numberOfLines={1} style={[local.bodySm, { color: colors.mutedText }]}>
                            {course.lecturer?.name || 'Lecturer not listed'}
                            {role === 'admin' ? ` · ${course.studentCount ?? 0} students` : ''}
                          </Text>
                        </Pressable>
                      </Link>
                      {role === 'admin' ? (
                        <Link href={`/course/${course._id}`} asChild>
                          <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.actionPill, { backgroundColor: colors.action }])}>
                            <Text style={[local.actionPillText, { color: colors.onAction }]}>Manage</Text>
                          </Pressable>
                        </Link>
                      ) : isEnrolled ? (
                        <Link href={`/course/${course._id}`} asChild>
                          <Pressable
                            accessibilityRole="button"
                            style={StyleSheet.flatten([local.registeredPill, { backgroundColor: colors.surface, borderColor: colors.border }])}
                          >
                            <Text style={[local.actionPillText, { color: colors.primary }]}>Registered</Text>
                          </Pressable>
                        </Link>
                      ) : (
                        <Link href={{ pathname: '/enroll-in-course', params: { courseId: course._id } }} asChild>
                          <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.actionPill, { backgroundColor: colors.action }])}>
                            <Text style={[local.actionPillText, { color: colors.onAction }]}>Register</Text>
                          </Pressable>
                        </Link>
                      )}
                    </View>
                  </View>
                );
              }}
            />
          </>
        )}
      </View>
      <LumenNavigation role={role} current="/browse-courses" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 44, height: 44 },
  createPill: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  createPillText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  controls: { gap: 8 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    borderWidth: 1,
    paddingHorizontal: 16,
    minHeight: 46,
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: 'LumenBody', fontSize: 15, minHeight: 44 },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: { fontFamily: 'LumenBody', fontSize: 13 },
  listContent: { gap: 12, paddingBottom: 112 },
  courseCard: { borderRadius: 24, borderWidth: 1, padding: 12, gap: 10 },
  thumbSmallWrap: { width: '100%', height: 84, borderRadius: 16, overflow: 'hidden', backgroundColor: '#031427' },
  thumbImg: { width: '100%', height: '100%' },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 4 },
  cardTextCol: { flex: 1, minWidth: 0, gap: 2 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  actionPill: { minHeight: 44, paddingHorizontal: 16, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  registeredPill: { minHeight: 44, paddingHorizontal: 16, borderRadius: 9999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actionPillText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  lecCard: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  lecBanner: { height: 128, width: '100%', position: 'relative', backgroundColor: '#031427' },
  lecBannerGrad: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(3, 20, 39, 0.35)' },
  lecCodeBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(3, 20, 39, 0.80)',
  },
  lecCodeText: { fontFamily: 'LumenMono', fontSize: 11, color: '#F8F9FF' },
  lecFooter: { padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  monoSub: { fontFamily: 'LumenMono', fontSize: 11 },
  chevronCircle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyCard: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 12 },
  emptyIconBox: { width: 56, height: 56, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyRoundIcon: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: 'LumenDisplay', fontSize: 18, textAlign: 'center' },
  emptySub: { fontFamily: 'LumenBody', fontSize: 14, textAlign: 'center' },
  clearBtn: { minHeight: 44, paddingHorizontal: 22, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  clearBtnText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
});
