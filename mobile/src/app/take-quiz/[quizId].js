import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import AppButton from '../../components/AppButton';
import ContentSkeleton from '../../components/ContentSkeleton';
import ErrorState from '../../components/ErrorState';
import LumenBackdrop from '../../components/LumenBackdrop';
import { LumenBackHeader } from '../../components/LumenHeader';
import LumenNavigation from '../../components/LumenNavigation';
import { getQuiz, getMyQuizAttempt, startQuiz, submitQuiz } from '../../services/quizService';
import { clearQuizDraft, getQuizDraft, saveQuizDraft } from '../../services/quizDraftStorage';
import getErrorMessage from '../../utils/getErrorMessage';
import getRouteParam from '../../utils/getRouteParam';
import { useLumenColors, useLumenStyles } from '../../styles';

const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

export default function TakeQuizScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const { quizId: routeQuizId } = useLocalSearchParams();
  const quizId = getRouteParam(routeQuizId);
  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [attemptStatus, setAttemptStatus] = useState('ready');
  const [quizKey, setQuizKey] = useState('');
  const [answers, setAnswers] = useState([]);
  const [endsAt, setEndsAt] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const submittingRef = useRef(false);

  const latestAnswers = useRef([]);
  const timedOut = useRef(false);

  const loadQuiz = useCallback(async () => {
    if (!quizId) {
      setError('Quiz not specified.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const quizResponse = await getQuiz(quizId);

      try {
        const attemptResponse = await getMyQuizAttempt(quizId);
        setAttempt(attemptResponse.data);
        setAttemptStatus(
          attemptResponse.data.status === 'in-progress' ? 'ready' : attemptResponse.data.status,
        );
      } catch (attemptError) {
        if (attemptError.response?.status !== 404) throw attemptError;
        setAttempt(null);
        setAttemptStatus('ready');
      }
      setQuiz(quizResponse.data);
    } catch (loadError) {
      setQuiz(null);
      setError(getErrorMessage(loadError, 'Could not load quiz'));
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    const timer = setTimeout(() => loadQuiz(), 0);
    return () => clearTimeout(timer);
  }, [loadQuiz]);

  const submitAnswers = useCallback(async () => {
    if (submittingRef.current || !quiz) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      const response = await submitQuiz(quizId, latestAnswers.current);
      setResult(response.data);
      await clearQuizDraft(attempt._id).catch(() => setError('Your attempt is finished, but the saved draft could not be removed.'));
      setAttemptStatus('submitted');
      setAttempt((current) => ({
        ...current,
        status: 'submitted',
        score: response.data.score,
        totalMarks: response.data.totalMarks,
      }));
    } catch (submitError) {
      if (submitError.response?.status === 409) {
        await loadQuiz();
      } else if (submitError.response?.data?.message?.startsWith('Time is up')) {
        await clearQuizDraft(attempt._id).catch(() => setError('Your attempt is finished, but the saved draft could not be removed.'));
        setAttemptStatus('expired');
        setAttempt((current) => ({ ...current, status: 'expired' }));
      } else {
        setError(getErrorMessage(submitError, 'Could not submit quiz'));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [attempt, quiz, quizId, loadQuiz]);

  useEffect(() => {
    if (attemptStatus !== 'in-progress' || !endsAt) return undefined;

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0 && !timedOut.current) {
        timedOut.current = true;
        submitAnswers();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [attemptStatus, endsAt, submitAnswers]);

  const startOrResume = async () => {
    if (quiz?.hasQuizKey && attempt?.status !== 'in-progress' && !quizKey.trim()) {
      setError('Enter the quiz enrollment key.');
      return;
    }
    setStarting(true);
    setError('');
    submittingRef.current = false;
    try {
      const response = await startQuiz(quizId, quizKey.trim() || undefined);
      setQuiz(response.data.quiz);
      setAttempt({ _id: response.data.attemptId, status: 'in-progress' });
      const savedAnswers = await getQuizDraft(response.data.attemptId, response.data.quiz.questions.length);
      const nextAnswers = savedAnswers || response.data.quiz.questions.map(() => null);
      setAnswers(nextAnswers);
      latestAnswers.current = nextAnswers;
      timedOut.current = false;
      setEndsAt(response.data.endsAt);
      setSecondsLeft(Math.max(0, Math.ceil((new Date(response.data.endsAt).getTime() - Date.now()) / 1000)));
      setAttemptStatus('in-progress');
      setResult(null);
    } catch (startError) {
      setError(getErrorMessage(startError, 'Could not start quiz'));
    } finally {
      setStarting(false);
    }
  };

  const courseId = typeof quiz?.course === 'object' ? quiz.course._id : quiz?.course;
  const courseCode = typeof quiz?.course === 'object' ? quiz.course.code : '';

  const updateAnswer = (questionIndex, selectedAnswer) => {
    if (submittingRef.current) return;
    const nextAnswers = latestAnswers.current.map((answer, index) => (index === questionIndex ? selectedAnswer : answer));
    setAnswers(nextAnswers);
    latestAnswers.current = nextAnswers;
    saveQuizDraft(attempt._id, nextAnswers).catch(() => setError('Your latest answers could not be saved on this device. Keep the quiz open.'));
  };

  const timerPill = quiz ? (
    <View style={[local.timerPill, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
      <Text
        style={[
          local.timerText,
          { color: attemptStatus === 'in-progress' && secondsLeft <= 60 ? colors.danger : colors.primary },
        ]}
      >
        {attemptStatus === 'in-progress' ? formatTime(secondsLeft) : `${quiz.timeLimit}:00`}
      </Text>
    </View>
  ) : null;

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <ScrollView contentContainerStyle={local.scrollContent} showsVerticalScrollIndicator={false}>
        <LumenBackHeader
          eyebrow={courseCode ? `${courseCode} · Quiz` : 'Timed quiz'}
          title={quiz?.title || 'Quiz'}
          backHref={courseId ? `/course/${courseId}` : '/home'}
          backLabel="Back to course"
          right={timerPill}
        />

        {loading ? (
          <ContentSkeleton count={3} />
        ) : !quiz ? (
          <ErrorState message={error || 'Quiz not found.'} onRetry={loadQuiz}>
            <Link href="/home" style={styles.textButtonLabel}>Back to home</Link>
          </ErrorState>
        ) : result ? (
          <View style={local.stack}>
            <View style={[local.resultCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              <Text style={[local.monoCode, { color: colors.primary }]}>QUIZ COMPLETE</Text>
              <Text style={[local.resultScore, { color: colors.text }]}>
                {result.score} / {result.totalMarks} · {result.percentage}%
              </Text>
              <Text style={[local.bodySm, { color: colors.mutedText, textAlign: 'center' }]}>
                Your attempt has been recorded within the {quiz.timeLimit}:00 time limit.
              </Text>
              <Link href={`/course/${courseId}`} asChild>
                <Pressable accessibilityRole="button" style={StyleSheet.flatten([styles.button, { width: '100%' }])}>
                  <Text style={styles.buttonText}>Back to course</Text>
                </Pressable>
              </Link>
            </View>

            {error ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text> : null}
            {result.review.map((item, index) => (
              <View key={`review-${index}`} style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.monoCode, { color: item.isCorrect ? colors.success : colors.danger }]}>
                  QUESTION {index + 1} · {item.isCorrect ? 'CORRECT' : 'INCORRECT'}
                </Text>
                <Text style={[local.cardTitle, { color: colors.text }]}>{item.question}</Text>
                <Text style={[local.bodySm, { color: colors.mutedText }]}>
                  Your answer: {item.yourAnswer === null ? 'Skipped' : quiz.questions[index].options[item.yourAnswer]}
                </Text>
                <Text style={[local.bodySm, { color: colors.primary }]}>
                  Correct answer: {quiz.questions[index].options[item.correctAnswer]}
                </Text>
              </View>
            ))}
          </View>
        ) : attemptStatus === 'submitted' || attemptStatus === 'expired' ? (
          <View style={[local.resultCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <Text style={[local.monoCode, { color: colors.primary }]}>
              {attemptStatus === 'submitted' ? 'COMPLETED' : 'EXPIRED'}
            </Text>
            <Text style={[local.resultScore, { color: colors.text }]}>{quiz.title}</Text>
            <Text style={[local.bodySm, { color: colors.mutedText, textAlign: 'center' }]}>
              {attemptStatus === 'submitted'
                ? `You already submitted this quiz. Score: ${attempt?.score ?? 0}/${attempt?.totalMarks ?? 0}.`
                : 'Your quiz attempt expired.'}
            </Text>
            {error ? <Text style={[local.errText, { color: colors.danger }]}>{error}</Text> : null}
            <Link href={`/course/${courseId}`} asChild>
              <Pressable accessibilityRole="button" style={StyleSheet.flatten([styles.button, { width: '100%' }])}>
                <Text style={styles.buttonText}>Back to course</Text>
              </Pressable>
            </Link>
          </View>
        ) : attemptStatus !== 'in-progress' ? (
          <View style={[local.gateCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <View style={local.gateTop}>
              <View style={[local.lockBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Rect width={18} height={11} x={3} y={11} rx={2} ry={2} />
                  <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </Svg>
              </View>
              <View style={local.gateMeta}>
                <Text style={[local.cardTitle, { color: colors.text }]}>
                  {quiz.hasQuizKey && attempt?.status !== 'in-progress' ? 'Enter quiz key' : quiz.title}
                </Text>
                <Text style={[local.monoSub, { color: colors.mutedText }]}>
                  {quiz.timeLimit}:00 limit · {quiz.questions.length} question(s)
                </Text>
              </View>
            </View>

            {attempt?.status === 'in-progress' ? (
              <Text style={[local.bodySm, { color: colors.primary }]}>
                You have an unfinished attempt. Resume it to continue.
              </Text>
            ) : null}

            {quiz.hasQuizKey && attempt?.status !== 'in-progress' ? (
              <View style={local.keyWrap}>
                <Text style={[local.bodySm, { color: colors.text, fontWeight: '600' }]}>Enrollment key</Text>
                <TextInput
                  accessibilityLabel="Quiz enrollment key"
                  placeholder="e.g. QUIZ-1010"
                  placeholderTextColor={colors.mutedText}
                  value={quizKey}
                  onChangeText={setQuizKey}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={[local.keyInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
              </View>
            ) : null}

            {error ? <Text style={[local.errText, { color: colors.danger }]}>{error}</Text> : null}

            <AppButton onPress={startOrResume} loading={starting} disabled={starting}>
              <Text style={styles.buttonText}>
                {attempt?.status === 'in-progress'
                  ? 'Resume quiz'
                  : quiz.hasQuizKey
                    ? 'Unlock & start quiz'
                    : 'Start quiz'}
              </Text>
            </AppButton>
          </View>
        ) : (
          <View style={local.stack}>
            {quiz.questions.map((question, questionIndex) => (
              <View
                key={question._id || `question-${questionIndex}`}
                style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
              >
                <Text style={[local.monoCode, { color: colors.primary }]}>
                  QUESTION {questionIndex + 1} OF {quiz.questions.length} · {question.marks} MARK(S)
                </Text>
                <Text style={[local.questionText, { color: colors.text }]}>{question.text}</Text>
                <View style={local.optionsList}>
                  {question.options.map((option, optionIndex) => {
                    const selected = answers[questionIndex] === optionIndex;
                    return (
                      <Pressable
                        key={`option-${optionIndex}`}
                        accessibilityRole="radio"
                        accessibilityLabel={`${question.text}. ${option}`}
                        accessibilityState={{ checked: selected }}
                        onPress={() => updateAnswer(questionIndex, optionIndex)}
                        style={[
                          local.optionRow,
                          {
                            backgroundColor: selected ? colors.primaryTint : colors.surface,
                            borderColor: selected ? colors.action : colors.border,
                          },
                        ]}
                      >
                        <View style={[local.radioOuter, { borderColor: selected ? colors.action : colors.mutedText }]}>
                          {selected ? <View style={[local.radioInner, { backgroundColor: colors.action }]} /> : null}
                        </View>
                        <Text style={[local.optionText, { color: colors.text }]}>{option}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {answers[questionIndex] !== null ? (
                  <Pressable onPress={() => updateAnswer(questionIndex, null)} style={styles.textButton}>
                    <Text style={styles.textButtonLabel}>Clear answer</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}

            {error ? <Text style={[local.errText, { color: colors.danger }]}>{error}</Text> : null}

            <AppButton onPress={submitAnswers} loading={submitting} disabled={submitting}>
              <Text style={styles.buttonText}>Submit quiz</Text>
            </AppButton>
          </View>
        )}
      </ScrollView>
      <LumenNavigation role="student" current="/tasks" />
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 112, gap: 14 },
  timerPill: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' },
  timerText: { fontFamily: 'LumenMono', fontSize: 13, fontVariant: ['tabular-nums'] },
  stack: { gap: 12 },
  gateCard: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 14 },
  gateTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lockBox: { width: 48, height: 48, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  gateMeta: { flex: 1, minWidth: 0, gap: 2 },
  keyWrap: { gap: 6 },
  keyInput: { minHeight: 46, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontFamily: 'LumenMono', fontSize: 14 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 10 },
  resultCard: { borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center', gap: 10 },
  resultScore: { fontFamily: 'LumenDisplay', fontSize: 22, textAlign: 'center' },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  monoSub: { fontFamily: 'LumenMono', fontSize: 11 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  questionText: { fontFamily: 'LumenBody', fontSize: 15, lineHeight: 21, fontWeight: '500' },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  errText: { fontFamily: 'LumenBody', fontSize: 13 },
  optionsList: { gap: 8 },
  optionRow: { minHeight: 46, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  radioOuter: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.8, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 8, height: 8, borderRadius: 4 },
  optionText: { flex: 1, fontFamily: 'LumenBody', fontSize: 14 },
});
