import TakeQuizScreen from '../../src/app/take-quiz/[quizId]';
import * as quizzes from '../../src/services/quizService';
import * as storage from 'expo-secure-store';
import { getQuizDraft, saveQuizDraft } from '../../src/services/quizDraftStorage';
import { clearSessionToken, getSessionToken } from '../../src/services/sessionStorage';
import { AxiosError } from 'axios';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '../../src/app/login';
import RegisterScreen from '../../src/app/register';
import { login, register } from '../../src/services/authService';
import { router } from 'expo-router';

jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return {
    useLocalSearchParams: () => ({ quizId: 'quiz' }),
    Link: ({ children }) => typeof children === 'string' ? <Text>{children}</Text> : children,
    router: { push: jest.fn(), replace: jest.fn() },
  };
});
jest.mock('../../src/services/authService', () => ({
  login: jest.fn(),
  register: jest.fn(),
}));
jest.mock('../../src/services/sessionStorage', () => ({
  clearSessionToken: jest.fn(),
  getSessionToken: jest.fn(),
  getSession: jest.fn().mockResolvedValue(null),
  saveSessionToken: jest.fn().mockResolvedValue(undefined),
}));

beforeEach(() => jest.clearAllMocks());

test('login error can be retried and successful sign-in replaces the route with Home', async () => {
  login.mockRejectedValueOnce({ response: { data: { message: 'Invalid email or password' } } });
  login.mockResolvedValueOnce({ data: { token: 'token', user: { _id: 'student' } } });
  await render(<LoginScreen />);
  await screen.findByText('Welcome back');
  await fireEvent.changeText(screen.getByLabelText('Email'), 'student@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'password');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(router.replace).toHaveBeenCalledWith('/home');
});

test('lecturer registration opens the pending approval screen', async () => {
  register.mockResolvedValueOnce({ data: {} });
  await render(<RegisterScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: 'Lecturer' }));
  await fireEvent.changeText(screen.getByLabelText('Full name'), 'Lecturer');
  await fireEvent.changeText(screen.getByLabelText('Email'), 'lecturer@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password (at least 6 characters)'), 'password');
  await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'password');
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
  expect(register).toHaveBeenCalledWith(expect.objectContaining({ role: 'lecturer' }));
  expect(router.replace).toHaveBeenCalledWith('/pending-approval');
});

jest.mock('../../src/services/quizService');
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

test('draft writes are ordered and separated by student attempt', async () => {
  const saved = new Map();
  storage.setItemAsync.mockImplementation(async (key, value) => saved.set(key, value));
  storage.getItemAsync.mockImplementation(async (key) => saved.get(key) ?? null);
  await Promise.all([saveQuizDraft('a', [0]), saveQuizDraft('a', [1])]);
  expect(await getQuizDraft('a', 1)).toEqual([1]);
  expect(await getQuizDraft('b', 1)).toBeNull();
  expect([...saved.keys()][0]).toMatch(/^[A-Za-z0-9_.-]+$/);
});

function mockUnfinishedQuiz() {
  const quiz = { title: 'Arithmetic', course: 'c', timeLimit: 10,
    questions: [{ text: 'Two plus two?', options: ['Three', 'Four'], marks: 1 }] };
  quizzes.getQuiz.mockResolvedValue({ data: quiz });
  quizzes.getMyQuizAttempt.mockResolvedValue({ data: { status: 'in-progress' } });
  quizzes.startQuiz.mockResolvedValue({ data: { quiz, attemptId: 'a', endsAt: new Date(Date.now() + 600000).toISOString() } });
}

test('resumed answers survive a failed submission and submit on retry', async () => {
  mockUnfinishedQuiz();
  storage.getItemAsync.mockResolvedValue('[1]');
  quizzes.submitQuiz.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({
    data: { score: 1, totalMarks: 1, percentage: 100, review: [] },
  });
  await render(<TakeQuizScreen />);
  await fireEvent.press(await screen.findByText('Resume quiz'));
  expect(screen.getByRole('radio', { name: 'Two plus two?. Four' })).toBeChecked();
  await fireEvent.press(screen.getByText('Submit quiz'));
  expect(await screen.findByText(/Could not submit quiz/)).toBeVisible();
  await fireEvent.press(screen.getByText('Submit quiz'));
  expect(quizzes.submitQuiz).toHaveBeenLastCalledWith('quiz', [1]);
  expect(await screen.findByText('QUIZ COMPLETE')).toBeVisible();
});

test('only protected 401 responses expire the saved session, once', async () => {
  const api = require('../../src/services/httpClient').default;
  api.defaults.baseURL = 'https://lumen.example/api';
  getSessionToken.mockResolvedValue('active');
  const fail = (status) => async (config) => {
    throw new AxiosError('Connection failed', undefined, config, {}, status ? { status } : undefined);
  };
  for (const status of [503, undefined]) {
    await expect(api.get('/auth/me', { adapter: fail(status) })).rejects.toThrow();
  }
  await expect(api.post('/auth/login', {}, { adapter: fail(401) })).rejects.toThrow();
  expect(clearSessionToken).not.toHaveBeenCalled();
  await Promise.allSettled([1, 2].map(() => api.get('/auth/me', { adapter: fail(401) })));
  expect(clearSessionToken).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledTimes(1);
});

test('an unset server address explains the problem before sending a request', async () => {
  const api = require('../../src/services/httpClient').default;
  const adapter = jest.fn();
  await expect(api.get('/auth/me', { baseURL: ' ', adapter })).rejects.toThrow(/server address/);
  expect(adapter).not.toHaveBeenCalled();
});

test('draft storage failure is visible while the selected answer stays on screen', async () => {
  mockUnfinishedQuiz();
  storage.getItemAsync.mockResolvedValue('[null]');
  storage.setItemAsync.mockRejectedValueOnce(new Error('Storage unavailable'));
  await render(<TakeQuizScreen />);
  await fireEvent.press(await screen.findByText('Resume quiz'));
  await fireEvent.press(screen.getByRole('radio', { name: 'Two plus two?. Four' }));
  expect(await screen.findByText(/latest answers could not be saved/)).toBeVisible();
  expect(screen.getByRole('radio', { name: 'Two plus two?. Four' })).toBeChecked();
});
