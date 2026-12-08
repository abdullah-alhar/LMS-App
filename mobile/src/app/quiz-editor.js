import ErrorState from '../components/ErrorState';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AppTextInput from '../components/AppTextInput';
import ContentSkeleton from '../components/ContentSkeleton';
import KeyboardForm from '../components/KeyboardForm';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import { createQuiz, getQuiz, updateQuiz } from '../services/quizService';
import getErrorMessage from '../utils/getErrorMessage';
import getRouteParam from '../utils/getRouteParam';
import { useLumenColors, useLumenStyles } from '../styles';

const newQuestion = () => ({
  text: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  marks: '1',
});

export default function QuizEditorScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const params = useLocalSearchParams();
  const courseId = getRouteParam(params.courseId);
  const quizId = getRouteParam(params.quizId);
  const [title, setTitle] = useState('');
  const [timeLimit, setTimeLimit] = useState('10');
  const [quizKey, setQuizKey] = useState('');
  const [questions, setQuestions] = useState([newQuestion()]);
  const [loadingQuiz, setLoadingQuiz] = useState(Boolean(quizId));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!quizId) return;
    const loadQuiz = async () => {
      try {
        const response = await getQuiz(quizId);
        setTitle(response.data.title);
        setTimeLimit(String(response.data.timeLimit));
        setQuizKey(response.data.quizKey || '');
        setQuestions(response.data.questions.map((question) => ({
          text: question.text,
          options: question.options,
          correctIndex: question.correctIndex,
          marks: String(question.marks),
        })));
      } catch (err) {
        setLoadError(getErrorMessage(err, 'Could not load quiz'));
      } finally {
        setLoadingQuiz(false);
      }
    };
    loadQuiz();
  }, [quizId, reload]);

  const updateQuestion = (questionIndex, changes) => {
    setQuestions((current) => current.map((question, index) => (
      index === questionIndex ? { ...question, ...changes } : question
    )));
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions((current) => current.map((question, index) => {
      if (index !== questionIndex) return question;
      const options = question.options.map((option, itemIndex) => (
        itemIndex === optionIndex ? value : option
      ));
      return { ...question, options };
    }));
  };

  const addOption = (questionIndex) => {
    setQuestions((current) => current.map((question, index) => (
      index === questionIndex && question.options.length < 6
        ? { ...question, options: [...question.options, ''] }
        : question
    )));
  };

  const removeOption = (questionIndex, optionIndex) => {
    setQuestions((current) => current.map((question, index) => {
      if (index !== questionIndex || question.options.length <= 2) return question;
      const options = question.options.filter((_, itemIndex) => itemIndex !== optionIndex);
      let correctIndex = question.correctIndex;
      if (correctIndex === optionIndex) correctIndex = Math.max(0, optionIndex - 1);
      else if (correctIndex > optionIndex) correctIndex -= 1;
      return { ...question, options, correctIndex };
    }));
  };

  const handleSave = async () => {
    setMessage('');
    if (!title.trim()) {
      setMessage('Enter a quiz title.');
      return;
    }
    if (!Number.isInteger(Number(timeLimit)) || Number(timeLimit) < 1 || Number(timeLimit) > 180) {
      setMessage('Time limit must be a whole number from 1 to 180 minutes.');
      return;
    }

    const preparedQuestions = questions.map((question) => ({
      text: question.text.trim(),
      options: question.options.map((option) => option.trim()),
      correctIndex: question.correctIndex,
      marks: Number(question.marks),
    }));

    for (let index = 0; index < preparedQuestions.length; index += 1) {
      const question = preparedQuestions[index];
      if (!question.text || question.options.some((option) => !option)) {
        setMessage(`Fill in the text and every option for question ${index + 1}.`);
        return;
      }
      if (!Number.isInteger(question.marks) || question.marks < 1) {
        setMessage(`Marks for question ${index + 1} must be a whole number of at least 1.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        timeLimit: Number(timeLimit),
        quizKey: quizKey.trim(),
        questions: preparedQuestions,
      };
      if (quizId) await updateQuiz(quizId, payload);
      else await createQuiz(courseId, payload);
      router.replace(`/course-quizzes/${courseId}`);
    } catch (err) {
      setMessage(getErrorMessage(err, 'Could not save quiz'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <KeyboardForm contentContainerStyle={local.scrollContent}>
        <LumenBackHeader
          eyebrow="Timed assessment"
          title={quizId ? 'Edit draft quiz' : 'Create quiz'}
          backHref={`/course-quizzes/${courseId}`}
          backLabel="Back to quizzes"
        />

        {loadError ? (
          <ErrorState message={loadError} onRetry={() => {
            setLoadError('');
            setLoadingQuiz(true);
            setReload((n) => n + 1);
          }} />
        ) : loadingQuiz ? (
          <ContentSkeleton count={3} />
        ) : (
          <View style={local.stack}>
            <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              <AppTextInput placeholder="Quiz title" value={title} onChangeText={setTitle} maxLength={150} />
              <View style={local.grid2}>
                <View style={{ flex: 1 }}>
                  <AppTextInput
                    placeholder="Time limit (min)"
                    value={timeLimit}
                    onChangeText={setTimeLimit}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppTextInput
                    placeholder="Quiz key (optional)"
                    value={quizKey}
                    onChangeText={setQuizKey}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                </View>
              </View>
            </View>

            {questions.map((question, questionIndex) => (
              <View
                key={`question-${questionIndex}`}
                style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
              >
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Question {questionIndex + 1}</Text>
                  {questions.length > 1 ? (
                    <Pressable
                      style={styles.textButton}
                      onPress={() => setQuestions((current) => current.filter((_, index) => index !== questionIndex))}
                    >
                      <Text style={styles.dangerButtonText}>Remove</Text>
                    </Pressable>
                  ) : null}
                </View>
                <AppTextInput
                  style={styles.multilineInput}
                  placeholder="Question text"
                  value={question.text}
                  onChangeText={(value) => updateQuestion(questionIndex, { text: value })}
                  multiline
                />
                <Text style={[local.hint, { color: colors.mutedText }]}>Tap the correct answer below.</Text>
                {question.options.map((option, optionIndex) => (
                  <View key={`option-${questionIndex}-${optionIndex}`} style={styles.optionEditorRow}>
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityLabel={`Mark option ${optionIndex + 1} as correct`}
                      accessibilityState={{ checked: question.correctIndex === optionIndex }}
                      style={[
                        styles.correctOptionButton,
                        question.correctIndex === optionIndex && styles.correctOptionSelected,
                      ]}
                      onPress={() => updateQuestion(questionIndex, { correctIndex: optionIndex })}
                    >
                      <Text style={styles.correctOptionText}>
                        {question.correctIndex === optionIndex ? '✓' : `${optionIndex + 1}`}
                      </Text>
                    </Pressable>
                    <AppTextInput
                      style={styles.optionInput}
                      placeholder={`Option ${optionIndex + 1}`}
                      value={option}
                      onChangeText={(value) => updateOption(questionIndex, optionIndex, value)}
                    />
                    {question.options.length > 2 ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Remove option ${optionIndex + 1}`} style={styles.textButton} onPress={() => removeOption(questionIndex, optionIndex)}>
                        <Text style={styles.dangerButtonText}>×</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))}
                {question.options.length < 6 ? (
                  <Pressable style={styles.secondaryAction} onPress={() => addOption(questionIndex)}>
                    <Text style={styles.secondaryButtonText}>Add option</Text>
                  </Pressable>
                ) : null}
                <AppTextInput
                  style={styles.marksInput}
                  placeholder="Marks"
                  value={question.marks}
                  onChangeText={(value) => updateQuestion(questionIndex, { marks: value })}
                  keyboardType="number-pad"
                />
              </View>
            ))}

            <Pressable style={styles.secondaryAction} onPress={() => setQuestions((current) => [...current, newQuestion()])}>
              <Text style={styles.secondaryButtonText}>Add question</Text>
            </Pressable>

            {message ? <Text style={styles.message}>{message}</Text> : null}
            <Pressable style={styles.button} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator color="#001D31" /> : <Text style={styles.buttonText}>{quizId ? 'Save draft' : 'Create draft'}</Text>}
            </Pressable>
          </View>
        )}
      </KeyboardForm>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48, gap: 14 },
  stack: { gap: 12 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 6 },
  grid2: { flexDirection: 'row', gap: 10 },
  hint: { fontFamily: 'LumenBody', fontSize: 12, marginBottom: 6 },
});
