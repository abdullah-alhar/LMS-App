import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import ContentSkeleton from '../../components/ContentSkeleton';
import ErrorState from '../../components/ErrorState';
import KeyboardForm from '../../components/KeyboardForm';
import LumenBackdrop from '../../components/LumenBackdrop';
import { LumenBackHeader } from '../../components/LumenHeader';
import LumenNavigation from '../../components/LumenNavigation';
import AssignmentForm from '../../features/assignments/components/AssignmentForm';
import StudentSubmissionForm from '../../features/assignments/components/StudentSubmissionForm';
import SubmissionReviewCard from '../../features/assignments/components/SubmissionReviewCard';
import { isCourseManager } from '../../features/courses/courseAccess';
import { getCurrentUser } from '../../services/authService';
import { getCourse } from '../../services/courseService';
import {
  createAssignment as createAssignmentRequest,
  deleteAssignment as deleteAssignmentRequest,
  getAssignmentSubmissions,
  getCourseAssignments,
  updateAssignment,
} from '../../services/assignmentService';
import getErrorMessage from '../../utils/getErrorMessage';
import getRouteParam from '../../utils/getRouteParam';
import { useLumenColors, useLumenStyles } from '../../styles';

function formatTimeLeft(dueDate, now) {
  const diff = new Date(dueDate).getTime() - now;
  if (diff <= 0) return 'Closed';
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h left`;
  const mins = Math.max(1, Math.floor((diff % 3600000) / 60000));
  return hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
}

export default function CourseAssignmentsScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const { courseId: routeCourseId, assignmentId: routeAssignmentId } = useLocalSearchParams();
  const courseId = getRouteParam(routeCourseId);
  const assignmentId = getRouteParam(routeAssignmentId);
  const [course, setCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState({});
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [expandedId, setExpandedId] = useState('');
  const [submissionsError, setSubmissionsError] = useState('');
  const [loadingSubmissionsId, setLoadingSubmissionsId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadAssignments = useCallback(async (showLoading = true) => {
    if (!courseId) {
      setError('Course not specified.');
      setLoading(false);
      return;
    }
    if (showLoading) setLoading(true);
    setError('');
    try {
      const [courseResponse, userResponse, assignmentsResponse] = await Promise.all([
        getCourse(courseId),
        getCurrentUser(),
        getCourseAssignments(courseId),
      ]);
      setCourse(courseResponse.data);
      setUser(userResponse.data);
      setAssignments(assignmentsResponse.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load assignments'));
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    const timer = setTimeout(() => loadAssignments(), 0);
    return () => clearTimeout(timer);
  }, [loadAssignments]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  const isManager = isCourseManager(course, user);

  const createAssignment = async (assignment) => {
    setMessage('');
    setSaving(true);
    try {
      await createAssignmentRequest(courseId, assignment);
      setMessage('Assignment created.');
      await loadAssignments(false);
      return true;
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not create assignment'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const loadSubmissions = async (targetId, toggle = true) => {
    if (toggle && expandedId === targetId) {
      setExpandedId('');
      return;
    }
    setExpandedId(targetId);
    setSubmissionsError('');
    setLoadingSubmissionsId(targetId);
    setMessage('');
    try {
      const response = await getAssignmentSubmissions(targetId);
      setSubmissions((current) => ({ ...current, [targetId]: response.data }));
    } catch (requestError) {
      setSubmissionsError(getErrorMessage(requestError, 'Could not load submissions'));
    } finally {
      setLoadingSubmissionsId('');
    }
  };

  const saveAssignment = async (targetId, changes) => {
    setSaving(true);
    setMessage('');
    try {
      const { data } = await updateAssignment(targetId, changes);
      setAssignments((current) => current
        .map((assignment) => (assignment._id === targetId ? data : assignment))
        .sort((first, second) => new Date(first.dueDate) - new Date(second.dueDate)));
      setEditingId('');
      setMessage('Assignment updated.');
      return true;
    } finally {
      setSaving(false);
    }
  };

  const deleteAssignment = async (targetId) => {
    setSaving(true);
    setMessage('');
    try {
      await deleteAssignmentRequest(targetId);
      setConfirmDeleteId('');
      setMessage('Assignment deleted.');
      await loadAssignments();
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not delete assignment'));
    } finally {
      setSaving(false);
    }
  };

  const visible = assignmentId ? assignments.filter((item) => item._id === assignmentId) : assignments;
  const role = user?.role || 'student';

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <KeyboardForm contentContainerStyle={local.scrollContent}>
        <LumenBackHeader
          eyebrow={course ? `${course.code} · Assignment` : 'Assignment'}
          title={assignmentId ? visible[0]?.title || 'Assignment' : 'Assignments'}
          backHref={`/course/${courseId}`}
          backLabel="Back to course"
        />

        {error ? (
          <ErrorState title="Assignments" message={error} onRetry={loadAssignments} />
        ) : loading ? (
          <ContentSkeleton count={3} />
        ) : (
          <View style={local.stack}>
            {message ? (
              <View style={[local.banner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text accessibilityLiveRegion="polite" style={[local.bodySm, { color: colors.text }]}>{message}</Text>
              </View>
            ) : null}

            {isManager && !assignmentId ? (
              <AssignmentForm onSave={createAssignment} saving={saving} />
            ) : null}

            {visible.length === 0 ? (
              <View style={[local.emptyCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.cardTitle, { color: colors.text }]}>No active assignment</Text>
                <Text style={[local.bodySm, { color: colors.mutedText, textAlign: 'center' }]}>
                  Assignments appear here only after your lecturer publishes one.
                </Text>
              </View>
            ) : null}

            {visible.map((assignment) => {
              if (isManager && editingId === assignment._id) {
                return (
                  <View key={assignment._id} style={styles.courseCard}>
                    <AssignmentForm
                      assignment={assignment}
                      onSave={(changes) => saveAssignment(assignment._id, changes)}
                      onCancel={() => setEditingId('')}
                      saving={saving}
                    />
                  </View>
                );
              }

              const submission = assignment.mySubmission;
              const deadlinePassed = currentTime > new Date(assignment.dueDate).getTime();

              return (
                <View key={assignment._id} style={local.asgStack}>
                  <View style={[local.windowCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                    <View style={local.windowLeft}>
                      <Text style={[local.monoCode, { color: colors.mutedText }]}>SUBMISSION WINDOW</Text>
                      <Text style={[local.cardTitle, { color: colors.text }]}>{assignment.title}</Text>
                      <Text style={[local.bodySm, { color: colors.mutedText }]}>
                        Due {new Date(assignment.dueDate).toLocaleString()} · Max {assignment.maxMarks} marks
                      </Text>
                    </View>
                    <View style={[local.badge, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
                      <Text style={[local.monoCode, { color: deadlinePassed ? colors.mutedText : colors.primary }]}>
                        {formatTimeLeft(assignment.dueDate, currentTime)}
                      </Text>
                    </View>
                  </View>

                  {assignment.instructions ? (
                    <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                      <Text style={[local.cardTitle, { color: colors.text }]}>Instructions</Text>
                      <Text style={[local.bodyMd, { color: colors.mutedText }]}>{assignment.instructions}</Text>
                    </View>
                  ) : null}

                  <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                    {isManager ? (
                      <View style={local.managerWrap}>
                        <View style={styles.actionRow}>
                          <Pressable
                            accessibilityRole="button"
                            style={styles.secondaryAction}
                            disabled={saving}
                            onPress={() => {
                              setConfirmDeleteId('');
                              setEditingId(assignment._id);
                            }}
                          >
                            <Text style={styles.secondaryButtonText}>Edit</Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            style={styles.secondaryAction}
                            onPress={() => loadSubmissions(assignment._id)}
                          >
                            <Text style={styles.secondaryButtonText}>
                              {loadingSubmissionsId === assignment._id
                                ? 'Loading…'
                                : expandedId === assignment._id ? 'Hide submissions' : 'View submissions'}
                            </Text>
                          </Pressable>
                        </View>

                        {confirmDeleteId === assignment._id ? (
                          <View style={styles.confirmBox}>
                            <Text style={[local.bodySm, { color: colors.text }]}>
                              Delete this assignment and all student submissions?
                            </Text>
                            <View style={styles.actionRow}>
                              <Pressable style={styles.dangerAction} onPress={() => deleteAssignment(assignment._id)} disabled={saving}>
                                <Text style={styles.dangerButtonText}>{saving ? 'Deleting…' : 'Yes, delete'}</Text>
                              </Pressable>
                              <Pressable style={styles.secondaryAction} onPress={() => setConfirmDeleteId('')}>
                                <Text style={styles.secondaryButtonText}>Cancel</Text>
                              </Pressable>
                            </View>
                          </View>
                        ) : (
                          <Pressable style={[styles.dangerAction, { marginTop: 8 }]} disabled={saving} onPress={() => setConfirmDeleteId(assignment._id)}>
                            <Text style={styles.dangerButtonText}>Delete assignment</Text>
                          </Pressable>
                        )}

                        {expandedId === assignment._id && submissionsError ? (
                          <ErrorState message={submissionsError} onRetry={() => loadSubmissions(assignment._id, false)} />
                        ) : null}
                        {expandedId === assignment._id && !submissionsError && loadingSubmissionsId !== assignment._id && (submissions[assignment._id] || []).length === 0 ? (
                          <Text style={[local.bodySm, { color: colors.mutedText, marginTop: 8 }]}>No submissions yet.</Text>
                        ) : null}
                        {expandedId === assignment._id ? (submissions[assignment._id] || []).map((item) => (
                          <SubmissionReviewCard
                            key={item._id}
                            submission={item}
                            assignment={assignment}
                            onGraded={() => loadSubmissions(assignment._id, false)}
                          />
                        )) : null}
                      </View>
                    ) : deadlinePassed ? (
                      <View style={local.managerWrap}>
                        {submission ? <StudentSubmissionForm assignment={assignment} submission={submission} readOnly /> : null}
                        <Text style={[local.bodySm, { color: colors.mutedText }]}>
                          The deadline has passed. Submissions are closed.
                        </Text>
                      </View>
                    ) : (
                      <StudentSubmissionForm assignment={assignment} submission={submission} onSubmitted={() => loadAssignments(false)} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </KeyboardForm>
      <LumenNavigation role={role} current="/tasks" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 112, gap: 14 },
  stack: { gap: 12 },
  asgStack: { gap: 10 },
  banner: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  windowCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  windowLeft: { flex: 1, minWidth: 0, gap: 2 },
  badge: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 8 },
  emptyCard: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 8 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  bodyMd: { fontFamily: 'LumenBody', fontSize: 15, lineHeight: 21 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  managerWrap: { gap: 8 },
});
