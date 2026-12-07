import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import ContentSkeleton from '../../components/ContentSkeleton';
import ErrorState from '../../components/ErrorState';
import LumenBackdrop from '../../components/LumenBackdrop';
import { LumenBackHeader } from '../../components/LumenHeader';
import LumenNavigation from '../../components/LumenNavigation';
import { isCourseManager } from '../../features/courses/courseAccess';
import { getCurrentUser } from '../../services/authService';
import { getCourse } from '../../services/courseService';
import { deleteQuiz as deleteQuizRequest, getCourseQuizzes, getMyQuizAttempt, setQuizPublished } from '../../services/quizService';
import getErrorMessage from '../../utils/getErrorMessage';
import getRouteParam from '../../utils/getRouteParam';
import { useLumenColors, useLumenStyles } from '../../styles';

export default function CourseQuizzesScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const { courseId: routeCourseId } = useLocalSearchParams();
  const courseId = getRouteParam(routeCourseId);
  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [actionQuizId, setActionQuizId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');

  const loadQuizzes = useCallback(async () => {
    if (!courseId) {
      setError('Course not specified.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [courseResponse, userResponse, quizzesResponse] = await Promise.all([
        getCourse(courseId),
        getCurrentUser(),
        getCourseQuizzes(courseId),
      ]);
      setCourse(courseResponse.data);
      setUser(userResponse.data);

      let loadedQuizzes = quizzesResponse.data;
      if (userResponse.data.role === 'student') {
        loadedQuizzes = await Promise.all(
          loadedQuizzes.map(async (quiz) => {
            try {
              const attemptResponse = await getMyQuizAttempt(quiz._id);
              return { ...quiz, myAttempt: attemptResponse.data };
            } catch (attemptError) {
              if (attemptError.response?.status === 404) return quiz;
              throw attemptError;
            }
          }),
        );
      }
      setQuizzes(loadedQuizzes);
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Could not load quizzes'));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    const timer = setTimeout(() => loadQuizzes(), 0);
    return () => clearTimeout(timer);
  }, [loadQuizzes]);

  const togglePublish = async (quiz) => {
    setActionQuizId(quiz._id);
    setMessage('');
    try {
      await setQuizPublished(quiz._id, !quiz.isPublished);
      setMessage(quiz.isPublished ? 'Quiz unpublished.' : 'Quiz published.');
      await loadQuizzes();
    } catch (actionError) {
      setMessage(getErrorMessage(actionError, 'Could not update quiz'));
    } finally {
      setActionQuizId('');
    }
  };

  const deleteQuiz = async (quizId) => {
    setActionQuizId(quizId);
    setMessage('');
    try {
      await deleteQuizRequest(quizId);
      setConfirmDeleteId('');
      setMessage('Quiz deleted.');
      await loadQuizzes();
    } catch (actionError) {
      setMessage(getErrorMessage(actionError, 'Could not delete quiz'));
    } finally {
      setActionQuizId('');
    }
  };

  const isManager = isCourseManager(course, user);
  const role = user?.role || 'student';

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader
          eyebrow={course ? `${course.code} · Quizzes` : 'Quizzes'}
          title="Quizzes"
          backHref={`/course/${courseId}`}
          backLabel="Back to course"
          right={
            isManager ? (
              <Link href={{ pathname: '/quiz-editor', params: { courseId } }} asChild>
                <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.createPill, { backgroundColor: colors.action }])}>
                  <Text style={[local.createText, { color: colors.onAction }]}>+ Create</Text>
                </Pressable>
              </Link>
            ) : null
          }
        />

        {message ? (
          <View style={[local.banner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <Text style={[local.bodySm, { color: colors.text }]}>{message}</Text>
          </View>
        ) : null}

        {error ? (
          <ErrorState title="Quizzes" message={error} onRetry={loadQuizzes} />
        ) : loading ? (
          <ContentSkeleton count={3} />
        ) : (
          <FlatList
            data={quizzes}
            keyExtractor={(quiz) => quiz._id}
            contentContainerStyle={local.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.bodySm, { color: colors.mutedText, textAlign: 'center' }]}>
                  {isManager ? 'No quizzes have been created for this course yet.' : 'No published quizzes are available yet.'}
                </Text>
              </View>
            }
            renderItem={({ item: quiz }) => {
              const attempt = quiz.myAttempt;
              return (
                <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                  <View style={local.cardTop}>
                    <View style={local.cardMeta}>
                      <Text style={[local.monoCode, { color: colors.primary }]}>
                        {quiz.timeLimit} MIN{quiz.hasQuizKey ? ' · KEY REQUIRED' : ''}
                      </Text>
                      <Text style={[local.cardTitle, { color: colors.text }]}>{quiz.title}</Text>
                      {isManager ? (
                        <Text style={[local.bodySm, { color: quiz.isPublished ? colors.success : colors.mutedText }]}>
                          {quiz.isPublished ? 'Published' : 'Draft'}
                        </Text>
                      ) : attempt ? (
                        <Text style={[local.bodySm, { color: colors.primary }]}>
                          {attempt.status === 'submitted'
                            ? `Completed · ${attempt.score}/${attempt.totalMarks}`
                            : attempt.status === 'expired'
                              ? 'Expired'
                              : 'In progress'}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {isManager ? (
                    <View style={local.managerActions}>
                      {!quiz.isPublished ? (
                        <Link href={{ pathname: '/quiz-editor', params: { courseId, quizId: quiz._id } }} asChild>
                          <Pressable style={styles.secondaryAction}>
                            <Text style={styles.secondaryButtonText}>Edit draft</Text>
                          </Pressable>
                        </Link>
                      ) : null}
                      <Pressable
                        style={styles.secondaryAction}
                        onPress={() => togglePublish(quiz)}
                        disabled={actionQuizId === quiz._id}
                      >
                        <Text style={styles.secondaryButtonText}>
                          {actionQuizId === quiz._id ? 'Saving…' : quiz.isPublished ? 'Unpublish' : 'Publish'}
                        </Text>
                      </Pressable>
                      <Link href={{ pathname: '/quiz-results/[quizId]', params: { quizId: quiz._id } }} asChild>
                        <Pressable style={styles.secondaryAction}>
                          <Text style={styles.secondaryButtonText}>Attempts</Text>
                        </Pressable>
                      </Link>
                      {confirmDeleteId === quiz._id ? (
                        <View style={styles.confirmBox}>
                          <Text style={styles.message}>Delete this quiz and its attempts?</Text>
                          <View style={styles.actionRow}>
                            <Pressable style={styles.dangerAction} onPress={() => deleteQuiz(quiz._id)} disabled={actionQuizId === quiz._id}>
                              <Text style={styles.dangerButtonText}>Yes, delete</Text>
                            </Pressable>
                            <Pressable style={styles.secondaryAction} onPress={() => setConfirmDeleteId('')}>
                              <Text style={styles.secondaryButtonText}>Cancel</Text>
                            </Pressable>
                          </View>
                        </View>
                      ) : (
                        <Pressable style={styles.dangerAction} onPress={() => setConfirmDeleteId(quiz._id)}>
                          <Text style={styles.dangerButtonText}>Delete</Text>
                        </Pressable>
                      )}
                    </View>
                  ) : (
                    <Link href={`/take-quiz/${quiz._id}`} asChild>
                      <Pressable style={styles.button}>
                        <Text style={styles.buttonText}>
                          {attempt?.status === 'in-progress' ? 'Resume quiz' : attempt ? 'View result' : 'Start quiz'}
                        </Text>
                      </Pressable>
                    </Link>
                  )}
                </View>
              );
            }}
          />
        )}
      </View>
      <LumenNavigation role={role} current={role === 'lecturer' ? '/materials' : '/tasks'} />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  createPill: { minHeight: 40, paddingHorizontal: 14, borderRadius: 9999, justifyContent: 'center' },
  createText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  banner: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  listContent: { gap: 12, paddingBottom: 112 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardMeta: { flex: 1, gap: 3 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13 },
  managerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
