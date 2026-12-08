import { fireEvent, render, screen } from '@testing-library/react-native';
import HomeScreen from '../../src/app/home';
import { getCurrentUser } from '../../src/services/authService';
import { getMyTasks } from '../../src/services/assignmentService';
import { getCourses, getDashboardStats, getMyCourses } from '../../src/services/courseService';
import { getRecentCourse } from '../../src/services/recentCourseStorage';
import { getPendingLecturers } from '../../src/services/userService';

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const { Slot } = require('expo-router/build/ui/Slot');
  return {
    Link: ({ asChild, children }) => (
      asChild ? <Slot>{children}</Slot> : <Text>{children}</Text>
    ),
    router: { push: jest.fn(), replace: jest.fn() },
    useFocusEffect: (effect) => {
      React.useEffect(() => effect(), [effect]);
    },
  };
});

jest.mock('../../src/services/authService', () => ({ getCurrentUser: jest.fn() }));
jest.mock('../../src/services/assignmentService', () => ({ getMyTasks: jest.fn() }));
jest.mock('../../src/services/courseService', () => ({
  getCourses: jest.fn(),
  getDashboardStats: jest.fn(),
  getMyCourses: jest.fn(),
}));
jest.mock('../../src/services/recentCourseStorage', () => ({ getRecentCourse: jest.fn() }));
jest.mock('../../src/services/sessionStorage', () => ({ clearSessionToken: jest.fn() }));
jest.mock('../../src/services/userService', () => ({ getPendingLecturers: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  getDashboardStats.mockResolvedValue({ data: {} });
  getRecentCourse.mockResolvedValue(null);
  getMyTasks.mockResolvedValue({ data: [] });
  getPendingLecturers.mockResolvedValue({ data: [] });
});

test('HomeScreen renders Link asChild elements through Expo Router Slot without array styles', async () => {
  getCurrentUser.mockResolvedValueOnce({ data: { _id: 'u1', name: 'Amina', role: 'student' } });
  getMyCourses.mockResolvedValueOnce({
    data: [{ _id: 'c1', code: 'CS101', title: 'Intro to CS', lecturer: { name: 'Dr. Lin' } }],
  });

  await render(<HomeScreen />);
  expect(await screen.findByText('Hi, Amina')).toBeOnTheScreen();
  expect(await screen.findByText('Open module')).toBeOnTheScreen();
  expect(screen.getAllByText('Intro to CS').length).toBeGreaterThan(0);
});

test('HomeScreen renders lecturer and admin views through Expo Router Slot without array styles', async () => {
  getCurrentUser.mockResolvedValueOnce({ data: { _id: 'u2', name: 'Dr. Lin', role: 'lecturer' } });
  getCourses.mockResolvedValueOnce({
    data: [{ _id: 'c1', code: 'CS101', title: 'Intro to CS', lecturer: { _id: 'u2' }, studentCount: 12 }],
  });

  const lecturerView = await render(<HomeScreen />);
  expect(await screen.findByText('Hi, Dr. Lin')).toBeOnTheScreen();
  expect(await screen.findByText('Open course')).toBeOnTheScreen();
  await lecturerView.unmount();

  getCurrentUser.mockResolvedValueOnce({ data: { _id: 'u3', name: 'Admin', role: 'admin' } });
  getCourses.mockResolvedValueOnce({ data: [] });

  await render(<HomeScreen />);
  expect(await screen.findByText('Admin home')).toBeOnTheScreen();
  expect(await screen.findByText('Browse & manage courses')).toBeOnTheScreen();
});

test('a failed dashboard shows an error and retry can reach the empty course list', async () => {
  getCurrentUser.mockResolvedValue({ data: { _id: 'u1', name: 'Amina', role: 'student' } });
  getDashboardStats.mockRejectedValueOnce({ response: { status: 503 } });
  getMyCourses.mockResolvedValue({ data: [] });
  await render(<HomeScreen />);
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/);
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('No enrolled courses yet')).toBeVisible();
});
