import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenShellHeader } from '../components/LumenHeader';
import LumenNavigation from '../components/LumenNavigation';
import { getCurrentUser } from '../services/authService';
import { getMyTasks } from '../services/assignmentService';
import { getCourses, getDashboardStats, getMyCourses } from '../services/courseService';
import { getRecentCourse } from '../services/recentCourseStorage';
import { clearSessionToken } from '../services/sessionStorage';
import { getPendingLecturers } from '../services/userService';
import { courseCoverSource, spotlightArt } from '../styles/lumenArtwork';
import { useLumenColors } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

function ChevronCircle({ colors }) {
  return (
    <View style={[local.chevronCircle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="m9 18 6-6-6-6" />
      </Svg>
    </View>
  );
}

export default function HomeScreen() {
  const colors = useLumenColors();
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingAccount, setLoadingAccount] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [accountError, setAccountError] = useState('');
  const [courseError, setCourseError] = useState('');
  const [recentCourse, setRecentCourse] = useState(null);
  const [nextAssignment, setNextAssignment] = useState(null);
  const [approvalCount, setApprovalCount] = useState(null);
  const hasLoadedRef = useRef(false);

  const loadAccount = useCallback(async (signal) => {
    setAccountError('');
    setCourseError('');
    if (!hasLoadedRef.current) {
      setLoadingAccount(true);
      setLoadingCourses(true);
    }

    try {
      const response = await getCurrentUser();
      if (signal?.aborted) return;
      const account = response.data;
      setUser(account);
      setLoadingAccount(false);

      const dashPromise = getDashboardStats().then(({ data }) => {
        if (!signal?.aborted) setStats(data);
      }).catch(() => {});

      if (account.role === 'student') {
        const [coursesRes, recentId] = await Promise.all([
          getMyCourses(),
          getRecentCourse(account._id).catch(() => null),
          dashPromise,
        ]);
        if (signal?.aborted) return;
        setCourses(coursesRes.data);
        setRecentCourse(recentId);
      } else {
        const coursesRes = await getCourses();
        if (signal?.aborted) return;
        const visibleCourses = account.role === 'admin'
          ? coursesRes.data
          : coursesRes.data.filter((course) => course.lecturer?._id === account._id);
        setCourses(visibleCourses);

        if (account.role === 'lecturer') {
          await Promise.all([
            dashPromise,
            getMyTasks().then(({ data }) => {
              if (!signal?.aborted) {
                setNextAssignment(data.find((item) => Date.parse(item.dueDate) > Date.now()) || null);
              }
            }).catch(() => {}),
          ]);
        } else {
          await Promise.all([
            dashPromise,
            getPendingLecturers().then(({ data }) => {
              if (!signal?.aborted) setApprovalCount(data.length);
            }).catch(() => {}),
          ]);
        }
      }
      hasLoadedRef.current = true;
    } catch (err) {
      if (signal?.aborted) return;
      if (err.response?.status === 401) {
        await clearSessionToken();
        router.replace('/login');
      } else if (!hasLoadedRef.current) {
        setAccountError(getErrorMessage(err, 'Could not load your account'));
      } else {
        setCourseError(getErrorMessage(err, 'Could not refresh courses'));
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingAccount(false);
        setLoadingCourses(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    loadAccount(controller.signal);
    return () => controller.abort();
  }, [loadAccount]));

  const role = user?.role || 'student';
  const featuredCourse = courses.find((course) => course._id === recentCourse) || courses[0];

  const headerRight = user?.role === 'student' || !user ? (
    <Link href="/profile" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="My profile"
        style={StyleSheet.flatten([local.avatarBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
      >
        {user?.avatar?.url ? (
          <Image source={{ uri: user.avatar.url }} style={local.avatarImg} />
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

  const pageTitle = !user
    ? 'Home'
    : user.role === 'admin'
      ? 'Admin home'
      : `Hi, ${user.name}`;

  const pendingApprovals = stats?.pendingApprovals ?? approvalCount ?? 0;

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <ScrollView contentContainerStyle={local.scrollContent} showsVerticalScrollIndicator={false}>
        <LumenShellHeader title={pageTitle} right={headerRight} />

        {accountError ? (
          <ErrorState title="Account" message={accountError} onRetry={() => loadAccount()} />
        ) : loadingAccount ? (
          <ContentSkeleton variant="home" count={2} />
        ) : (
          <>
            {role === 'student' ? (
              <>
                {loadingCourses && !courses.length ? (
                  <ContentSkeleton variant="home" count={2} />
                ) : (
                  <>
                    <View style={[local.spotlightCard, { borderColor: colors.darkBorder }]}>
                      <Image source={spotlightArt} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} resizeMode="cover" accessible={false} />
                      <View style={local.spotlightShade} pointerEvents="none" />
                      <View style={local.spotlightTop}>
                        <View style={local.spotlightCopy}>
                          <Text style={local.spotlightMono}>
                            {featuredCourse ? 'RECENT MODULE' : 'GETTING STARTED'}
                          </Text>
                          <Text style={local.spotlightTitle}>
                            {featuredCourse ? featuredCourse.title : 'Explore Lumen courses'}
                          </Text>
                          <Text style={local.spotlightSub}>
                            {featuredCourse
                              ? `${featuredCourse.lecturer?.name || 'Lecturer'} · ${featuredCourse.code}`
                              : 'Browse the course catalog and enroll with your course key.'}
                          </Text>
                        </View>
                        <View style={local.spotlightIcon}>
                          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#93CCFF" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                            <Path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                            <Path d="M14 2v4a2 2 0 0 0 2 2h4" />
                            <Path d="M10 9H8" />
                            <Path d="M16 13H8" />
                            <Path d="M16 17H8" />
                          </Svg>
                        </View>
                      </View>
                      <View style={local.spotlightBottom}>
                        <Text style={local.spotlightMeta}>
                          {featuredCourse ? 'PDF · Slides · Lab' : `${stats?.pendingTasksCount ?? 0} tasks active`}
                        </Text>
                        <Link href={featuredCourse ? `/course/${featuredCourse._id}` : '/browse-courses'} asChild>
                          <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.spotlightBtn, { backgroundColor: colors.action }])}>
                            <Text style={[local.spotlightBtnText, { color: colors.onAction }]}>
                              {featuredCourse ? 'Open module' : 'Browse courses'}
                            </Text>
                            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="m9 18 6-6-6-6" />
                            </Svg>
                          </Pressable>
                        </Link>
                      </View>
                    </View>

                    <View style={local.sectionRow}>
                      <Text style={[local.sectionHeading, { color: colors.text }]}>My courses</Text>
                      <Text style={[local.monoCount, { color: colors.mutedText }]}>
                        {courses.length} enrolled
                      </Text>
                    </View>

                    {courseError ? (
                      <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.bodySm, { color: colors.text }]}>{courseError}</Text>
                      </View>
                    ) : courses.length === 0 ? (
                      <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder, alignItems: 'center', paddingVertical: 24, gap: 12 }]}>
                        <Text style={[local.cardTitle, { color: colors.text }]}>No enrolled courses yet</Text>
                        <Link href="/browse-courses" asChild>
                          <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.spotlightBtn, { backgroundColor: colors.action }])}>
                            <Text style={[local.spotlightBtnText, { color: colors.onAction }]}>Browse courses</Text>
                          </Pressable>
                        </Link>
                      </View>
                    ) : (
                      <View style={local.cardStack}>
                        {courses.map((course, idx) => (
                          <Link key={course._id} href={`/course/${course._id}`} asChild>
                            <Pressable
                              accessibilityRole="button"
                              style={StyleSheet.flatten([local.courseCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
                            >
                              <View style={local.thumbWrap}>
                                <Image source={courseCoverSource(course, idx)} style={local.thumbImg} resizeMode="cover" />
                              </View>
                              <View style={local.cardFooter}>
                                <View style={local.cardTextCol}>
                                  <Text style={[local.monoCode, { color: colors.primary }]}>{course.code}</Text>
                                  <Text numberOfLines={1} style={[local.cardTitle, { color: colors.text }]}>{course.title}</Text>
                                  <Text style={[local.bodySm, { color: colors.mutedText }]}>
                                    {course.lecturer?.name || 'Lecturer not listed'}
                                  </Text>
                                </View>
                                <ChevronCircle colors={colors} />
                              </View>
                            </Pressable>
                          </Link>
                        ))}
                      </View>
                    )}
                  </>
                )}
              </>
            ) : role === 'lecturer' ? (
              <>
                {loadingCourses && !courses.length && !stats ? (
                  <ContentSkeleton variant="home" count={2} />
                ) : (
                  <>
                    <View style={[local.spotlightCard, { borderColor: colors.darkBorder }]}>
                      <Image source={spotlightArt} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} resizeMode="cover" accessible={false} />
                      <View style={local.spotlightShade} pointerEvents="none" />
                      <View style={local.spotlightTop}>
                        <View style={local.spotlightCopy}>
                          <Text style={local.spotlightMono}>
                            {stats?.pendingAssignment ? 'NEEDS REVIEW' : nextAssignment ? 'UPCOMING ASSIGNMENT' : 'TEACHING'}
                          </Text>
                          <Text style={local.spotlightTitle}>
                            {stats?.pendingAssignment?.title || nextAssignment?.title || featuredCourse?.title || 'Create your first course'}
                          </Text>
                          <Text style={local.spotlightSub}>
                            {stats?.pendingAssignment
                              ? `${stats.pendingAssignment.course?.title} · ${stats.pendingAssignment.course?.code}`
                              : nextAssignment
                                ? `${nextAssignment.course?.title} · ${nextAssignment.course?.code}`
                                : featuredCourse
                                  ? `${featuredCourse.code} · ${featuredCourse.semester || 'Active term'}`
                                  : 'Add modules, videos, and assessments for students.'}
                          </Text>
                        </View>
                        <View style={local.spotlightIcon}>
                          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#93CCFF" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                            <Path d="M9 11l3 3L22 4" />
                            <Path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                          </Svg>
                        </View>
                      </View>
                      <View style={local.spotlightBottom}>
                        <Text style={local.spotlightMeta}>
                          {stats?.pendingAssignment
                            ? `${stats.pendingAssignment.pendingCount} marks pending`
                            : `${stats?.toGradeCount ?? 0} to grade`}
                        </Text>
                        <Link
                          href={
                            stats?.pendingAssignment
                              ? { pathname: '/course-assignments/[courseId]', params: { courseId: stats.pendingAssignment.course._id, assignmentId: stats.pendingAssignment._id } }
                              : nextAssignment
                                ? { pathname: '/course-assignments/[courseId]', params: { courseId: nextAssignment.course._id, assignmentId: nextAssignment._id } }
                                : featuredCourse
                                  ? `/course/${featuredCourse._id}`
                                  : '/create-course'
                          }
                          asChild
                        >
                          <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.spotlightBtn, { backgroundColor: colors.action }])}>
                            <Text style={[local.spotlightBtnText, { color: colors.onAction }]}>
                              {stats?.pendingAssignment ? 'Review marks' : nextAssignment ? 'Open assignment' : featuredCourse ? 'Open course' : 'Create course'}
                            </Text>
                            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="m9 18 6-6-6-6" />
                            </Svg>
                          </Pressable>
                        </Link>
                      </View>
                    </View>

                    <View style={local.metricsRow3}>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>COURSES</Text>
                        <Text style={[local.metricVal, { color: colors.text }]}>{stats?.totalCourses ?? courses.length}</Text>
                      </View>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>STUDENTS</Text>
                        <Text style={[local.metricVal, { color: colors.text }]}>{stats?.totalStudents ?? 0}</Text>
                      </View>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>TO GRADE</Text>
                        <Text style={[local.metricVal, { color: colors.primary }]}>{stats?.toGradeCount ?? 0}</Text>
                      </View>
                    </View>

                    <View style={local.sectionRow}>
                      <Text style={[local.sectionHeading, { color: colors.text }]}>Teaching</Text>
                      <Link href="/browse-courses" asChild>
                        <Pressable accessibilityRole="button" style={local.viewAllBtn}>
                          <Text style={[local.monoLink, { color: colors.primary }]}>View all</Text>
                        </Pressable>
                      </Link>
                    </View>

                    {courses.length === 0 ? (
                      <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder, alignItems: 'center', paddingVertical: 20 }]}>
                        <Text style={[local.bodySm, { color: colors.mutedText }]}>You do not have any courses yet.</Text>
                      </View>
                    ) : (
                      <View style={local.cardStack}>
                        {courses.map((course, idx) => (
                          <Link key={course._id} href={`/course/${course._id}`} asChild>
                            <Pressable
                              accessibilityRole="button"
                              style={StyleSheet.flatten([local.courseCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
                            >
                              <View style={local.thumbWrap}>
                                <Image source={courseCoverSource(course, idx)} style={local.thumbImg} resizeMode="cover" />
                              </View>
                              <View style={local.cardFooter}>
                                <View style={local.cardTextCol}>
                                  <Text style={[local.monoCode, { color: colors.primary }]}>{course.code}</Text>
                                  <Text numberOfLines={1} style={[local.cardTitle, { color: colors.text }]}>{course.title}</Text>
                                  <Text style={[local.bodySm, { color: colors.mutedText }]}>
                                    {course.studentCount ?? 0} students{course.semester ? ` · ${course.semester}` : ''}
                                  </Text>
                                </View>
                                <ChevronCircle colors={colors} />
                              </View>
                            </Pressable>
                          </Link>
                        ))}
                      </View>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                {loadingCourses && !stats ? (
                  <ContentSkeleton variant="home" count={2} />
                ) : (
                  <>
                    <View style={local.metricsRow3}>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>COURSES</Text>
                        <Text style={[local.metricVal, { color: colors.text }]}>{stats?.totalCourses ?? courses.length}</Text>
                      </View>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>LECTURERS</Text>
                        <Text style={[local.metricVal, { color: colors.text }]}>{stats?.totalLecturers ?? 0}</Text>
                      </View>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>STUDENTS</Text>
                        <Text style={[local.metricVal, { color: colors.primary }]}>{stats?.totalStudents ?? 0}</Text>
                      </View>
                    </View>

                    <View style={local.metricsRow2}>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>ENROLLMENTS</Text>
                        <Text style={[local.cardTitle, { color: colors.text }]}>{stats?.totalEnrollments ?? 0} active</Text>
                      </View>
                      <View style={[local.metricCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                        <Text style={[local.monoCode, { color: colors.mutedText }]}>CURRENT TERM</Text>
                        <Text style={[local.cardTitle, { color: colors.text }]}>Sem 1 · {new Date().getFullYear()}</Text>
                      </View>
                    </View>

                    <View style={[local.spotlightCard, { borderColor: colors.darkBorder }]}>
                      <Image source={spotlightArt} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} resizeMode="cover" accessible={false} />
                      <View style={local.spotlightShade} pointerEvents="none" />
                      <View style={local.spotlightTop}>
                        <View style={local.spotlightCopy}>
                          <Text style={local.spotlightMono}>ACCESS QUEUE</Text>
                          <Text style={local.spotlightTitle}>Account approvals</Text>
                          <Text style={local.spotlightSub}>Review lecturer & student accounts</Text>
                        </View>
                        <View style={local.spotlightIcon}>
                          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#93CCFF" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                            <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <Circle cx={9} cy={7} r={4} />
                            <Path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                            <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
                          </Svg>
                        </View>
                      </View>
                      <View style={local.spotlightBottom}>
                        <Text style={local.spotlightMeta}>{pendingApprovals} pending</Text>
                        <Link href={pendingApprovals > 0 ? '/lecturer-approvals' : '/manage-users'} asChild>
                          <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.spotlightBtn, { backgroundColor: colors.action }])}>
                            <Text style={[local.spotlightBtnText, { color: colors.onAction }]}>
                              {pendingApprovals > 0 ? 'Review queue' : 'Manage users'}
                            </Text>
                            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="m9 18 6-6-6-6" />
                            </Svg>
                          </Pressable>
                        </Link>
                      </View>
                    </View>

                    <Text style={[local.sectionHeading, { color: colors.text }]}>Quick actions</Text>
                    <View style={local.cardStack}>
                      <Link href="/browse-courses" asChild>
                        <Pressable
                          accessibilityRole="button"
                          style={StyleSheet.flatten([local.quickCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
                        >
                          <View style={local.cardTextCol}>
                            <Text style={[local.cardTitle, { color: colors.text }]}>Browse & manage courses</Text>
                            <Text style={[local.bodySm, { color: colors.mutedText }]}>Search catalog, edit materials & marks</Text>
                          </View>
                          <ChevronCircle colors={colors} />
                        </Pressable>
                      </Link>
                      <Link href="/lecturer-approvals" asChild>
                        <Pressable
                          accessibilityRole="button"
                          style={StyleSheet.flatten([local.quickCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}
                        >
                          <View style={local.cardTextCol}>
                            <Text style={[local.cardTitle, { color: colors.text }]}>Account approvals</Text>
                            <Text style={[local.bodySm, { color: colors.mutedText }]}>
                              {pendingApprovals} pending lecturer {pendingApprovals === 1 ? 'request' : 'requests'}
                            </Text>
                          </View>
                          <ChevronCircle colors={colors} />
                        </Pressable>
                      </Link>
                    </View>
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
      <LumenNavigation role={role} current="/home" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 108, gap: 14 },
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
  spotlightCard: {
    borderRadius: 24,
    backgroundColor: '#031427',
    borderWidth: 1,
    padding: 16,
    gap: 14,
    overflow: 'hidden',
  },
  spotlightShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3, 20, 39, 0.72)',
  },
  spotlightTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  spotlightCopy: { flex: 1, gap: 3 },
  spotlightMono: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6, color: '#93CCFF' },
  spotlightTitle: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26, letterSpacing: -0.45, color: '#F8F9FF' },
  spotlightSub: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18, color: '#9CACC5' },
  spotlightIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0B1C30',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotlightBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  spotlightMeta: { fontFamily: 'LumenMono', fontSize: 11, color: '#9CACC5' },
  spotlightBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  spotlightBtnText: { fontFamily: 'LumenDisplay', fontSize: 14, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionHeading: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26, letterSpacing: -0.45 },
  monoCount: { fontFamily: 'LumenMono', fontSize: 11 },
  viewAllBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  monoLink: { fontFamily: 'LumenMono', fontSize: 12, fontWeight: '600' },
  cardStack: { gap: 12 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16 },
  courseCard: { borderRadius: 24, borderWidth: 1, padding: 12, gap: 10 },
  thumbWrap: { width: '100%', height: 96, borderRadius: 16, overflow: 'hidden', backgroundColor: '#031427' },
  thumbImg: { width: '100%', height: '100%' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 4, paddingBottom: 2 },
  cardTextCol: { flex: 1, minWidth: 0, gap: 2 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  chevronCircle: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  metricsRow3: { flexDirection: 'row', gap: 8 },
  metricsRow2: { flexDirection: 'row', gap: 8 },
  metricCard: { flex: 1, borderRadius: 24, borderWidth: 1, padding: 14, gap: 4 },
  metricVal: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26 },
  quickCard: { borderRadius: 24, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
