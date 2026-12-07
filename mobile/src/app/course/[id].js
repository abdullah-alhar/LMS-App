import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, Link, router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import ContentSkeleton from '../../components/ContentSkeleton';
import ErrorState from '../../components/ErrorState';
import KeyboardForm from '../../components/KeyboardForm';
import LumenBackdrop from '../../components/LumenBackdrop';
import { LumenBackHeader } from '../../components/LumenHeader';
import LumenNavigation from '../../components/LumenNavigation';
import CourseMaterialsSection from '../../features/courses/components/CourseMaterialsSection';
import CourseEditorForm from '../../features/courses/components/CourseEditorForm';
import CourseEnrollmentPanel from '../../features/courses/components/CourseEnrollmentPanel';
import EnrolledStudentsList from '../../features/courses/components/EnrolledStudentsList';
import { isCourseManager } from '../../features/courses/courseAccess';
import { getCurrentUser } from '../../services/authService';
import {
  deleteCourse,
  getCourse,
  getCourseStudents,
  getMyCourses,
  leaveCourse,
  updateCourse,
} from '../../services/courseService';
import { clearSessionToken } from '../../services/sessionStorage';
import { saveRecentCourse } from '../../services/recentCourseStorage';
import { courseCoverSource } from '../../styles/lumenArtwork';
import getRouteParam from '../../utils/getRouteParam';
import getErrorMessage from '../../utils/getErrorMessage';
import { useLumenColors, useLumenStyles } from '../../styles';

export default function CourseDetailScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const { id } = useLocalSearchParams();
  const courseId = getRouteParam(id);
  const [course, setCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [students, setStudents] = useState([]);
  const [isManager, setIsManager] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentsError, setStudentsError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeTab, setActiveTab] = useState('Materials');
  const [copiedKey, setCopiedKey] = useState(false);

  const loadCourse = useCallback(async () => {
    if (!courseId) {
      setError('Course not specified.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setStudentsError('');

    try {
      const [courseResponse, userResponse] = await Promise.all([
        getCourse(courseId),
        getCurrentUser(),
      ]);
      const loadedCourse = courseResponse.data;
      const loadedUser = userResponse.data;
      const canManageCourse = isCourseManager(loadedCourse, loadedUser);

      setCourse(loadedCourse);
      setUser(loadedUser);
      setIsManager(canManageCourse);

      let enrolled = canManageCourse;
      if (loadedUser.role === 'student') {
        const myCoursesResponse = await getMyCourses();
        enrolled = myCoursesResponse.data.some((item) => String(item._id) === String(courseId));
      }
      setIsEnrolled(enrolled);

      if (canManageCourse) {
        try {
          const studentsResponse = await getCourseStudents(courseId);
          setStudents(studentsResponse.data);
        } catch (studentsRequestError) {
          setStudentsError(getErrorMessage(studentsRequestError, 'Could not load students'));
        }
      }
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        await clearSessionToken();
        router.replace('/login');
      } else {
        setError(getErrorMessage(requestError, 'Could not load course'));
      }
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    const timer = setTimeout(() => loadCourse(), 0);
    return () => clearTimeout(timer);
  }, [loadCourse]);

  useEffect(() => {
    if (isEnrolled && user?.role === 'student' && user._id && courseId) {
      saveRecentCourse(user._id, courseId).catch(() => {});
    }
  }, [courseId, isEnrolled, user]);

  const handleLeave = async () => {
    setSaving(true);
    try {
      const response = await leaveCourse(courseId);
      setIsEnrolled(false);
      setMessage(response.data.message);
      return true;
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not leave course'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCourse = async (changes, thumbnail) => {
    setMessage('');
    if (!changes.title || !changes.code) {
      setMessage('Course title and code are required.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await updateCourse(courseId, changes, thumbnail);
      setCourse((current) => ({
        ...current,
        ...changes,
        year: data.year,
        semester: data.semester,
        thumbnail: data.thumbnail,
        ...(changes.enrolKey ? { enrolKey: changes.enrolKey } : {}),
      }));
      setEditMode(false);
      setMessage('Course updated.');
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not update course'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async () => {
    setSaving(true);
    try {
      await deleteCourse(courseId);
      router.replace('/home');
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not delete course'));
      setConfirmDelete(false);
    } finally {
      setSaving(false);
    }
  };

  const copyEnrolKey = () => {
    if (!course?.enrolKey) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(course.enrolKey).catch(() => {});
    }
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 1800);
  };

  const role = user?.role || 'student';

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <KeyboardForm contentContainerStyle={styles.detailPage}>
        <LumenBackHeader
          eyebrow={isManager && course ? course.code : undefined}
          title={isManager && course ? course.title : 'Course detail'}
          backHref="/browse-courses"
          backLabel="Back to courses"
          largeTitle={!isManager}
        />

        {error ? (
          <ErrorState title="Course" message={error} onRetry={loadCourse}>
            <Link href="/browse-courses" style={styles.secondaryButtonText}>Back to courses</Link>
          </ErrorState>
        ) : loading || !course ? (
          <ContentSkeleton variant="detail" count={3} />
        ) : (
          <View style={local.content}>
            {editMode ? (
              <CourseEditorForm
                course={course}
                saving={saving}
                onSave={handleSaveCourse}
                onCancel={() => setEditMode(false)}
              />
            ) : !isManager ? (
              <View style={[local.overviewCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <View style={local.thumbWrap}>
                  <Image source={courseCoverSource(course, 0)} style={local.thumbImg} resizeMode="cover" />
                </View>
                <View style={local.overviewRow}>
                  <View style={local.overviewText}>
                    <Text style={[local.monoCode, { color: colors.primary }]}>{course.code}</Text>
                    <Text style={[local.courseTitle, { color: colors.text }]}>{course.title}</Text>
                    <Text style={[local.bodySm, { color: colors.mutedText }]}>
                      {course.lecturer?.name || 'Lecturer not listed'}
                    </Text>
                  </View>
                  <View style={[local.statusPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[local.monoCode, { color: isEnrolled ? colors.primary : colors.mutedText }]}>
                      {isEnrolled ? 'REGISTERED' : 'AVAILABLE'}
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}

            {message ? (
              <View style={[local.feedbackBox, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.bodySm, { color: colors.text }]}>{message}</Text>
              </View>
            ) : null}

            {!isManager && role === 'student' && !isEnrolled ? (
              <Link href={{ pathname: '/enroll-in-course', params: { courseId } }} asChild>
                <Pressable accessibilityRole="button" style={styles.button}>
                  <Text style={styles.buttonText}>Enroll in course</Text>
                </Pressable>
              </Link>
            ) : null}

            {!editMode && isManager ? (
              <View accessibilityRole="tablist" style={[local.segmentedBar, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                {['Materials', 'Students', 'Details'].map((label) => {
                  const selected = activeTab === label;
                  return (
                    <Pressable
                      key={label}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      onPress={() => setActiveTab(label)}
                      style={[local.segTab, selected && { backgroundColor: colors.action }]}
                    >
                      <Text style={[local.segText, { color: selected ? colors.onAction : colors.mutedText }]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {!editMode && (isEnrolled || isManager) && (!isManager || activeTab === 'Materials') ? (
              <View style={local.sectionStack}>
                <CourseMaterialsSection courseId={courseId} isManager={isManager} />

                <View style={[local.assessCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                  <View style={local.assessMeta}>
                    <Text style={[local.courseTitle, { color: colors.text }]}>Assignments</Text>
                    <Text style={[local.bodySm, { color: colors.mutedText }]}>
                      {isManager ? 'Create assignments and grade student submissions.' : 'View deadlines and submit your coursework.'}
                    </Text>
                  </View>
                  <Link href={`/course-assignments/${courseId}`} asChild>
                    <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.pillBtn, { backgroundColor: colors.action }])}>
                      <Text style={[local.pillBtnText, { color: colors.onAction }]}>Open assignments</Text>
                    </Pressable>
                  </Link>
                </View>

                <View style={[local.assessCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                  <View style={local.assessMeta}>
                    <Text style={[local.courseTitle, { color: colors.text }]}>Timed quizzes</Text>
                    <Text style={[local.bodySm, { color: colors.mutedText }]}>
                      {isManager ? 'Create, publish, and review student quiz attempts.' : 'Take published timed quizzes for this course.'}
                    </Text>
                  </View>
                  <Link href={`/course-quizzes/${courseId}`} asChild>
                    <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.pillBtn, { backgroundColor: colors.action }])}>
                      <Text style={[local.pillBtnText, { color: colors.onAction }]}>Open quizzes</Text>
                    </Pressable>
                  </Link>
                </View>

                {!isManager && role === 'student' && isEnrolled ? (
                  <CourseEnrollmentPanel isEnrolled saving={saving} onLeave={handleLeave} />
                ) : null}
              </View>
            ) : null}

            {!editMode && isManager && activeTab === 'Students' ? (
              <EnrolledStudentsList students={students} error={studentsError} />
            ) : null}

            {!editMode && isManager && activeTab === 'Details' ? (
              <View style={[local.detailsCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                {course.enrolKey ? (
                  <View style={local.detailBlock}>
                    <Text style={[local.bodySm, { color: colors.mutedText }]}>Enrollment code</Text>
                    <View style={local.enrolRow}>
                      <Text style={[local.monoCodeLg, { color: colors.text }]}>{course.enrolKey}</Text>
                      <Pressable accessibilityRole="button" onPress={copyEnrolKey} style={[local.copyBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                          <Rect width={14} height={14} x={8} y={8} rx={2} ry={2} />
                          <Path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                        </Svg>
                        <Text style={[local.copyText, { color: colors.text }]}>{copiedKey ? 'Copied' : 'Copy'}</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                <View style={local.detailBlock}>
                  <Text style={[local.bodySm, { color: colors.mutedText }]}>Term</Text>
                  <Text style={[local.bodyMd, { color: colors.text }]}>
                    {[course.semester, course.year].filter(Boolean).join(' · ') || 'Active term'}
                  </Text>
                </View>

                <View style={local.detailBlock}>
                  <Text style={[local.bodySm, { color: colors.mutedText }]}>Lecturer</Text>
                  <Text style={[local.bodyMd, { color: colors.text }]}>{course.lecturer?.name || 'Not listed'}</Text>
                </View>

                <View style={local.detailBlock}>
                  <Text style={[local.bodySm, { color: colors.mutedText }]}>Description</Text>
                  <Text style={[local.bodyMd, { color: colors.text }]}>
                    {course.description || 'No description provided.'}
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <Pressable style={styles.secondaryAction} onPress={() => setEditMode(true)}>
                    <Text style={styles.secondaryButtonText}>Edit course</Text>
                  </Pressable>
                  <Pressable style={styles.dangerAction} onPress={() => setConfirmDelete(true)}>
                    <Text style={styles.dangerButtonText}>Delete course</Text>
                  </Pressable>
                </View>

                {confirmDelete ? (
                  <View style={styles.confirmBox}>
                    <Text style={[local.bodySm, { color: colors.text }]}>
                      Delete this course, its materials, quizzes, assignments, and enrolments?
                    </Text>
                    <View style={styles.actionRow}>
                      <Pressable style={styles.dangerAction} onPress={handleDeleteCourse} disabled={saving}>
                        <Text style={styles.dangerButtonText}>{saving ? 'Deleting…' : 'Yes, delete'}</Text>
                      </Pressable>
                      <Pressable style={styles.secondaryAction} onPress={() => setConfirmDelete(false)}>
                        <Text style={styles.secondaryButtonText}>Cancel</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        )}
      </KeyboardForm>
      <LumenNavigation role={role} current={role === 'lecturer' ? '/materials' : '/browse-courses'} />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: 12, marginTop: 6 },
  overviewCard: { borderRadius: 24, borderWidth: 1, padding: 12, gap: 10 },
  thumbWrap: { width: '100%', height: 84, borderRadius: 16, overflow: 'hidden', backgroundColor: '#031427' },
  thumbImg: { width: '100%', height: '100%' },
  overviewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 4 },
  overviewText: { flex: 1, minWidth: 0, gap: 2 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  monoCodeLg: { fontFamily: 'LumenMono', fontSize: 15 },
  courseTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  bodyMd: { fontFamily: 'LumenBody', fontSize: 15, lineHeight: 21 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  statusPill: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4 },
  feedbackBox: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  segmentedBar: { flexDirection: 'row', borderRadius: 9999, borderWidth: 1, padding: 4, gap: 4 },
  segTab: { flex: 1, minHeight: 44, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  sectionStack: { gap: 12 },
  assessCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 12 },
  assessMeta: { gap: 4 },
  pillBtn: { minHeight: 44, borderRadius: 9999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  pillBtnText: { fontFamily: 'LumenDisplay', fontSize: 14, fontWeight: '700' },
  detailsCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 14 },
  detailBlock: { gap: 3 },
  enrolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  copyBtn: { minHeight: 38, paddingHorizontal: 12, borderRadius: 9999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copyText: { fontFamily: 'LumenBody', fontSize: 12, fontWeight: '700' },
});
