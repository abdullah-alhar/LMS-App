import { render, screen } from '@testing-library/react-native';
import LumenNavigation from '../../src/components/LumenNavigation';

jest.mock('expo-router', () => {
  const { Slot } = require('expo-router/build/ui/Slot');
  return { Link: ({ children }) => <Slot>{children}</Slot> };
});

test('student and admin navigation render through Expo Router Slot', async () => {
  const view = await render(<LumenNavigation role="student" current="/home" />);
  expect(screen.getByRole('tab', { name: 'Home', selected: true })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Browse', selected: false })).toBeOnTheScreen();
  await view.rerender(<LumenNavigation role="admin" current="/manage-users" />);
  expect(screen.getByRole('tab', { name: 'Users', selected: true })).toBeOnTheScreen();
});
