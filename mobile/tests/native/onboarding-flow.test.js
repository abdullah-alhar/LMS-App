import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import SplashScreen from '../../src/app/index';
import GetStartedScreen from '../../src/app/get-started';
import LoginScreen from '../../src/app/login';
import RegisterScreen from '../../src/app/register';
import ForgotPasswordScreen from '../../src/app/forgot-password';
import { getCurrentUser } from '../../src/services/authService';
import { getSession } from '../../src/services/sessionStorage';

jest.mock('../../src/services/authService', () => ({ getCurrentUser: jest.fn() }));
jest.mock('../../src/services/sessionStorage', () => ({ getSession: jest.fn() }));

test('a tap with no saved session opens onboarding and Get started opens a usable login form', async () => {
  getSession.mockResolvedValue(null);
  await renderRouter({
    index: SplashScreen,
    'get-started': GetStartedScreen,
    login: LoginScreen,
    register: RegisterScreen,
    'forgot-password': ForgotPasswordScreen,
  });
  expect(screen.getByTestId('splash-backdrop')).toHaveStyle({ position: 'absolute', top: 0, bottom: 0 });
  await fireEvent.press(screen.getByRole('button', { name: 'Lumen' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Get started' }));
  expect(await screen.findByText('Welcome back')).toBeVisible();
  expect(screen.getByLabelText('Email')).toBeVisible();
  await fireEvent.press(screen.getByText('Forgot password?'));
  expect(await screen.findByText('Reset your password')).toBeVisible();
});

test('the splash advances to Get started without a tap', async () => {
  getSession.mockResolvedValue(null);
  await renderRouter({ index: SplashScreen, 'get-started': GetStartedScreen });
  await act(async () => { jest.advanceTimersByTime(1500); });
  expect(await screen.findByRole('button', { name: 'Get started' })).toBeVisible();
});

test('startup keeps the saved login through an outage and retries the session check', async () => {
  getSession.mockResolvedValue({ token: 'existing' });
  getCurrentUser.mockRejectedValueOnce({ response: { status: 503 } }).mockResolvedValueOnce({ data: {} });
  await renderRouter({ index: SplashScreen, home: () => null });
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/);
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  await act(async () => { jest.advanceTimersByTime(1500); });
  expect(screen).toHavePathname('/home');
});
