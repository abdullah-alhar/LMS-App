import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { LumenTheme } from '../../src/styles';
import { LumenBackHeader, LumenShellHeader } from '../../src/components/LumenHeader';
import AuthScene from '../../src/components/AuthScene';
import GetStartedScreen from '../../src/app/get-started';

function AppearanceHarness({ children }) {
  const [mode, setMode] = useState('light');
  return (
    <LumenTheme.Provider value={{ mode, reduceMotion: true, toggle: () => setMode(mode === 'light' ? 'dark' : 'light') }}>
      {children}
    </LumenTheme.Provider>
  );
}

test.each([
  ['onboarding', <GetStartedScreen />],
  ['authentication', <AuthScene heading="Welcome" />],
  ['main tabs', <LumenShellHeader title="Home" />],
  ['detail screens', <LumenBackHeader title="Course" />],
])('%s exposes one switch and supports both appearance states', async (_, children) => {
  await render(<AppearanceHarness>{children}</AppearanceHarness>);
  const toggle = () => screen.getByRole('switch', { name: 'Dark appearance' });
  expect(toggle()).not.toBeChecked();
  await fireEvent.press(toggle());
  expect(toggle()).toBeChecked();
  await fireEvent.press(toggle());
  expect(toggle()).not.toBeChecked();
});
