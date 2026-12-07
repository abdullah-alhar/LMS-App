import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import ContentSkeleton from '../../components/ContentSkeleton';
import ErrorState from '../../components/ErrorState';
import LumenBackdrop from '../../components/LumenBackdrop';
import { LumenBackHeader } from '../../components/LumenHeader';
import { getQuiz, getQuizAttempts } from '../../services/quizService';
import getErrorMessage from '../../utils/getErrorMessage';
import getRouteParam from '../../utils/getRouteParam';
import { useLumenColors } from '../../styles';

export default function QuizResultsScreen() {
  const colors = useLumenColors();
  const { quizId: routeQuizId } = useLocalSearchParams();
  const quizId = getRouteParam(routeQuizId);
  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadResults = useCallback(async () => {
    if (!quizId) {
      setError('Quiz not specified.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [quizResponse, attemptsResponse] = await Promise.all([
        getQuiz(quizId),
        getQuizAttempts(quizId),
      ]);
      setQuiz(quizResponse.data);
      setAttempts(attemptsResponse.data);
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Could not load results'));
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    const timer = setTimeout(() => loadResults(), 0);
    return () => clearTimeout(timer);
  }, [loadResults]);

  const courseId = typeof quiz?.course === 'object' ? quiz.course._id : quiz?.course;

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader
          eyebrow={quiz ? quiz.title : 'Quiz results'}
          title="Quiz attempts"
          backHref={courseId ? `/course-quizzes/${courseId}` : '/home'}
          backLabel="Back to quizzes"
        />

        {error ? (
          <ErrorState title="Quiz attempts" message={error} onRetry={loadResults} />
        ) : loading ? (
          <ContentSkeleton count={3} />
        ) : (
          <FlatList
            data={attempts}
            keyExtractor={(attempt) => attempt._id}
            contentContainerStyle={local.listContent}
            ListHeaderComponent={
              <Text style={[local.monoCount, { color: colors.mutedText }]}>
                {attempts.length} ATTEMPT(S)
              </Text>
            }
            ListEmptyComponent={
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.bodySm, { color: colors.mutedText }]}>
                  No students have started this quiz yet.
                </Text>
              </View>
            }
            renderItem={({ item: attempt }) => (
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.cardTitle, { color: colors.text }]}>{attempt.student?.name || 'Student'}</Text>
                <Text style={[local.bodySm, { color: colors.mutedText }]}>{attempt.student?.email}</Text>
                <Text style={[local.monoCode, { color: colors.primary }]}>
                  {attempt.status === 'submitted'
                    ? `Score: ${attempt.score}/${attempt.totalMarks} · ${Math.round((attempt.score / attempt.totalMarks) * 100)}%`
                    : attempt.status === 'expired'
                      ? 'Expired'
                      : 'In progress'}
                </Text>
                <Text style={[local.bodySm, { color: colors.mutedText }]}>
                  Started: {new Date(attempt.startedAt).toLocaleString()}
                </Text>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  listContent: { gap: 10, paddingBottom: 40 },
  monoCount: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6, marginBottom: 4 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 4 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 12, marginTop: 4 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13 },
});
