import * as SecureStore from 'expo-secure-store';

// The server assigns one attempt per student and quiz.
const draftKey = (attemptId) => `quiz-draft.${attemptId}`;
let pending = Promise.resolve();

function inOrder(operation) {
  pending = pending.then(operation, operation);
  return pending;
}

export const getQuizDraft = (attemptId, questionCount) => inOrder(async () => {
  const saved = await SecureStore.getItemAsync(draftKey(attemptId));
  if (saved === null) return null;
  const answers = JSON.parse(saved);
  if (!Array.isArray(answers) || answers.length !== questionCount) {
    throw new Error('The saved answers could not be restored.');
  }
  return answers;
});

export const saveQuizDraft = (attemptId, answers) =>
  inOrder(() => SecureStore.setItemAsync(draftKey(attemptId), JSON.stringify(answers)));

export const clearQuizDraft = (attemptId) =>
  inOrder(() => SecureStore.deleteItemAsync(draftKey(attemptId)));
