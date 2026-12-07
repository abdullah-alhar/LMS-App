import { fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '../../src/app/login';
import RegisterScreen from '../../src/app/register';
import { login, register } from '../../src/services/authService';
import { router } from 'expo-router';

jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return {
    Link: ({ children }) => typeof children === 'string' ? <Text>{children}</Text> : children,
    router: { push: jest.fn(), replace: jest.fn() },
  };
});
jest.mock('../../src/services/authService', () => ({
  login: jest.fn(),
  register: jest.fn(),
}));
jest.mock('../../src/services/sessionStorage', () => ({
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
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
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
