import { runInNewContext } from 'node:vm';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import YouTubeLessonPlayer from '../../src/features/materials/YouTubeLessonPlayer';

const mockInject = jest.fn();

jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    WebView: React.forwardRef((props, ref) => {
      React.useImperativeHandle(ref, () => ({ injectJavaScript: mockInject }));
      return <View {...props} />;
    }),
  };
});

const player = () => <YouTubeLessonPlayer id="M7lc1UVf-VE" title="LMS lesson" baseUrl="https://host.exp.exponent/" />;
const press = (name) => fireEvent.press(screen.getByRole('button', { name }));
const webView = () => screen.getByTestId('lesson-webview', { includeHiddenElements: true });
const queryWebView = () => screen.queryByTestId('lesson-webview', { includeHiddenElements: true });
const message = (type, payload = {}) => fireEvent(webView(), 'message', {
  nativeEvent: { data: JSON.stringify({ type, ...payload }) },
});

function iframeUrl() {
  const { html } = webView().props.source;
  const src = html.match(/<iframe[^>]* src="([^"]+)"/)[1].replace(/&amp;/g, '&');
  return new URL(src);
}

async function pauseAt(position) {
  await message('ready', { duration: 600 });
  await press('Pause');
  expect(mockInject).toHaveBeenLastCalledWith(expect.stringContaining('lmsPlayer?.pause'));
  await message('paused', { position });
}

beforeEach(() => {
  mockInject.mockClear();
  jest.spyOn(console, 'debug').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('shows the LMS poster until the first Play, then sends the requested iframe settings', async () => {
  await render(player());
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
  expect(queryWebView()).toBeNull();
  await press('Play');
  const url = iframeUrl();
  expect(url.origin).toBe('https://www.youtube-nocookie.com');
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    controls: '0', fs: '0', disablekb: '1', rel: '0',
    iv_load_policy: '3', playsinline: '1', enablejsapi: '1',
    origin: 'https://host.exp.exponent', start: '0',
  });
  const { html } = webView().props.source;
  const variables = JSON.parse(html.match(/playerVars: (\{[^\n]+\}),/)[1]);
  expect(variables).toMatchObject({ controls: 0, fs: 0, disablekb: 1, rel: 0, origin: 'https://host.exp.exponent' });
});

test('Pause at 1:23 unmounts the WebView and shows the LMS poster', async () => {
  await render(player());
  await press('Play');
  await pauseAt(83);
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
  expect(screen.getByText('1:23 / 10:00')).toBeOnTheScreen();
  expect(queryWebView()).toBeNull();
});

test('Play resumes using the position captured from the paused player', async () => {
  await render(player());
  await press('Play');
  await pauseAt(83.4);
  await press('Play');
  expect(iframeUrl().searchParams.get('start')).toBe('83');
  expect(webView().props.source.html).toContain('seekTo(83.4, true)');
});

test('ten pause and resume cycles ignore early zero reports and stale messages', async () => {
  await render(player());
  await press('Play');
  await pauseAt(83);
  for (let iteration = 0; iteration < 10; iteration += 1) {
    await press('Play');
    expect(iframeUrl().searchParams.get('start')).toBe(String(83 + iteration));
    await message('progress', { position: 0 });
    const staleCallback = webView().props.onMessage;
    await pauseAt(84 + iteration);
    await act(() => staleCallback({ nativeEvent: { data: '{"type":"ended"}' } }));
    expect(queryWebView()).toBeNull();
  }
  await press('Play');
  expect(iframeUrl().searchParams.get('start')).toBe('93');
});

test('pause before the player is ready retains the prior position', async () => {
  await render(player());
  await press('Play');
  await pauseAt(83);
  await press('Play');
  await press('Pause');
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
  await press('Play');
  expect(iframeUrl().searchParams.get('start')).toBe('83');
  await message('ready', { duration: 600 });
  await press('Pause');
  await message('paused');
  await press('Play');
  expect(iframeUrl().searchParams.get('start')).toBe('83');
});

test('leaving the screen while paused leaves no WebView or pending timeout', async () => {
  jest.useFakeTimers();
  const view = await render(player());
  await press('Play');
  await pauseAt(83);
  await view.unmount();
  await act(() => jest.runOnlyPendingTimers());
  expect(queryWebView()).toBeNull();
});

test('ended playback unmounts the WebView and returns to the poster', async () => {
  await render(player());
  await press('Play');
  await message('progress', { position: 90, duration: 90 });
  await message('ended');
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
  expect(queryWebView()).toBeNull();
  await press('Play');
  expect(iframeUrl().searchParams.get('start')).toBe('0');
});

test('loading status stays until playback starts', async () => {
  await render(player());
  await press('Play');
  expect(screen.getByText('Loading video…')).toBeOnTheScreen();
  await message('ready', { duration: 600 });
  expect(screen.getByText('Loading video…')).toBeOnTheScreen();
  await message('playing');
  expect(screen.queryByText('Loading video…')).toBeNull();
});

test('the HTML bridge times out if YouTube never starts playback', async () => {
  await render(player());
  await press('Play');
  const { html } = webView().props.source;
  const script = html.match(/<script>([\s\S]+)<\/script>/)[1];
  const postMessage = jest.fn();
  const setTimeout = jest.fn();
  runInNewContext(script, {
    window: { ReactNativeWebView: { postMessage }, addEventListener: jest.fn() },
    document: { createElement: () => ({}), head: { append: jest.fn() } },
    navigator: { onLine: true },
    setTimeout,
    clearTimeout: jest.fn(),
    clearInterval: jest.fn(),
  });
  const [[timeout, delay]] = setTimeout.mock.calls;
  expect(delay).toBe(15000);
  timeout();
  const [[payload]] = postMessage.mock.calls;
  await fireEvent(webView(), 'message', { nativeEvent: { data: payload } });
  expect(screen.getByText('The player took too long to start.')).toBeOnTheScreen();
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
});

test('seek and mute controls send commands to the bridge', async () => {
  await render(player());
  await press('Play');
  await message('ready', { duration: 600 });
  await message('playing');
  await press('+10 s');
  expect(mockInject).toHaveBeenLastCalledWith('window.lmsPlayer?.seek(10); true;');
  await press('Mute');
  expect(mockInject).toHaveBeenLastCalledWith('window.lmsPlayer?.mute(true); true;');
  await press('Unmute');
  expect(mockInject).toHaveBeenLastCalledWith('window.lmsPlayer?.mute(false); true;');
});

test('the video settings sheet selects a reported playback speed', async () => {
  await render(player());
  await press('Play');
  await message('ready', { duration: 600, rates: [1, 1.5] });
  await message('playing');
  await press('Video settings');
  await fireEvent.press(screen.getByRole('radio', { name: '1.5×' }));
  expect(mockInject).toHaveBeenLastCalledWith('window.lmsPlayer?.speed(1.5); true;');
  await press('Done');
  expect(screen.queryByRole('radio', { name: '1.5×' })).toBeNull();
});

test('makes the WebView non-interactive while keeping the LMS controls available', async () => {
  await render(player());
  await press('Play');
  expect(screen.getByTestId('lesson-video-surface', { includeHiddenElements: true }).props).toMatchObject({
    pointerEvents: 'none',
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  });
  expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Mute' })).toBeOnTheScreen();
});

test('allows the lesson embed and blocks links and playlists', async () => {
  await render(player());
  await press('Play');
  const navigate = webView().props.onShouldStartLoadWithRequest;
  expect(navigate({ url: iframeUrl().href, isTopFrame: false })).toBe(true);
  expect(navigate({ url: iframeUrl().href, isTopFrame: true })).toBe(false);
  expect(navigate({ url: `${iframeUrl().href}&list=PL123` })).toBe(false);
  expect(navigate({ url: 'https://www.youtube.com/watch?v=M7lc1UVf-VE' })).toBe(false);
  expect(navigate({ url: 'youtube://watch?v=M7lc1UVf-VE' })).toBe(false);
});

test('rejects an invalid video ID before loading a WebView', async () => {
  await render(<YouTubeLessonPlayer id="PL-invalid-id" title="Lesson" baseUrl="https://host.exp.exponent/" />);
  await press('Play');
  expect(screen.getByText('This video link is invalid.')).toBeOnTheScreen();
  expect(queryWebView()).toBeNull();
});

test('shows the offline error and returns to the poster', async () => {
  await render(player());
  await press('Play');
  await fireEvent(webView(), 'error', { nativeEvent: { code: -1009 } });
  expect(screen.getByText('No internet connection.')).toBeOnTheScreen();
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
});

test('pauses when the app goes to the background', async () => {
  const remove = jest.fn();
  const listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove });
  await render(player());
  await press('Play');
  await message('ready', { duration: 600 });
  await message('playing');
  const [, changeState] = listen.mock.lastCall;
  await act(() => changeState('background'));
  expect(mockInject).toHaveBeenLastCalledWith('window.lmsPlayer?.pause(undefined); true;');
  await message('paused', { position: 83 });
  expect(screen.getByTestId('lesson-poster')).toBeOnTheScreen();
  expect(remove).toHaveBeenCalled();
});
