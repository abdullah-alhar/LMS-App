import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import VideoSettings from './VideoSettings';
import { webUrl } from './materialUrls';
import youtubePlayerHtml, { youtubeEmbed } from './youtubePlayerHtml';
import { useLumenStyles } from '../../styles';
import { colors } from '../../styles/theme';

const frameHosts = new Set(['www.youtube-nocookie.com', 'www.youtube.com']);
const fallbackRates = [1, 1.25, 1.5, 2];
const validTime = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

function clock(seconds) {
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export default function YouTubeLessonPlayer({ id, title, baseUrl }) {
  const styles = useLumenStyles();
  const webView = useRef(null);
  const playback = useRef(null);
  const sessionNumber = useRef(0);
  const ready = useRef(false);
  const resumeTime = useRef(0);
  const pauseTimer = useRef(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [rates, setRates] = useState(fallbackRates);
  const [settings, setSettings] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => clearTimeout(pauseTimer.current), []);

  const remember = (time) => {
    if (!validTime(time)) return;
    resumeTime.current = time;
    setPosition(time);
  };

  const stop = () => {
    // Unmount the embed instead of covering it with an overlay when showing the LMS poster.
    clearTimeout(pauseTimer.current);
    pauseTimer.current = null;
    ready.current = false;
    playback.current = null;
    setSession(null);
    setLoading(false);
    setPausing(false);
  };

  useEffect(() => {
    if (!session || !loading) return;
    const timer = setTimeout(() => {
      setError('The video took too long to start. Please try again.');
      stop();
    }, 30000);
    return () => clearTimeout(timer);
  }, [session, loading]);

  const command = (name, value) => {
    webView.current?.injectJavaScript(`window.lmsPlayer?.${name}(${JSON.stringify(value)}); true;`);
  };

  const play = () => {
    if (playback.current) return;
    if (typeof id !== 'string' || !/^[\w-]{11}$/.test(id)) {
      setError('This video link is invalid.');
      return;
    }
    setError('');
    const embed = youtubeEmbed(id, new URL(baseUrl).origin, resumeTime.current);
    const next = {
      key: ++sessionNumber.current,
      start: resumeTime.current,
      source: { html: youtubePlayerHtml(embed, { position: resumeTime.current, muted, rate }), baseUrl },
    };
    playback.current = next;
    setLoading(true);
    setSession(next);
  };

  const pause = () => {
    if (!playback.current || pauseTimer.current !== null) return;
    if (!ready.current || !webView.current) {
      stop();
      return;
    }
    setPausing(true);
    pauseTimer.current = setTimeout(stop, 350);
    command('pause');
  };

  useEffect(() => {
    if (!session) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause();
    });
    return () => subscription.remove();
  });

  const onMessage = ({ nativeEvent }, currentSession) => {
    if (currentSession !== playback.current) return;
    try {
      const message = JSON.parse(nativeEvent.data);
      if (message.type === 'ready') {
        ready.current = true;
        if (validTime(message.duration)) setDuration(message.duration);
        if (Array.isArray(message.rates) && message.rates.length) setRates(message.rates);
      } else if (message.type === 'playing') {
        setLoading(false);
      } else if (message.type === 'progress' || message.type === 'paused') {
        if (validTime(message.duration)) setDuration(message.duration);
        // Some embeds initially report zero while seeking to a saved position.
        if (message.position !== 0 || currentSession.start === 0 || resumeTime.current === 0) {
          remember(message.position);
        }
        if (message.type === 'paused') stop();
      } else if (message.type === 'ended') {
        remember(0);
        stop();
      } else if (message.type === 'error') {
        setError(message.message || 'Could not play this video.');
        stop();
      }
    } catch {
      // Ignore unrelated messages from the WebView.
    }
  };

  const seek = (delta) => {
    const target = Math.min(duration || Infinity, Math.max(0, resumeTime.current + delta));
    remember(target);
    if (session) command('seek', target);
  };

  const changeMuted = () => {
    setMuted(!muted);
    if (session) command('mute', !muted);
  };

  const changeRate = (next) => {
    setRate(next);
    if (session) command('speed', next);
  };

  const onWebViewError = (event) => {
    if (session !== playback.current) return;
    const { code, description } = event?.nativeEvent ?? {};
    const offline = code === -1009 || description === 'net::ERR_INTERNET_DISCONNECTED';
    setError(offline ? 'No internet connection.' : 'Could not play this video. Check your connection and try again.');
    stop();
  };

  return (
    <>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      <View style={videoStyles.videoArea}>
        {session ? (
          <View
            testID="lesson-video-surface"
            style={videoStyles.surface}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <WebView
              key={session.key}
              testID="lesson-webview"
              ref={webView}
              source={session.source}
              originWhitelist={['*']}
              onMessage={(event) => onMessage(event, session)}
              onShouldStartLoadWithRequest={({ url, isTopFrame }) => {
                if (url === baseUrl || url === 'about:blank') return true;
                const destination = webUrl(url);
                return Boolean(
                  isTopFrame !== true && destination?.protocol === 'https:' && !destination.port
                  && frameHosts.has(destination.hostname) && destination.pathname === `/embed/${id}`
                  && !destination.searchParams.has('list') && !destination.searchParams.has('playlist')
                );
              }}
              onError={onWebViewError}
              onRenderProcessGone={onWebViewError}
              onContentProcessDidTerminate={onWebViewError}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptCanOpenWindowsAutomatically={false}
              setSupportMultipleWindows={false}
              allowFileAccess={false}
              sharedCookiesEnabled={false}
              thirdPartyCookiesEnabled={false}
              incognito
            />
          </View>
        ) : (
          <View testID="lesson-poster" accessibilityLabel={`${title} video poster`} style={videoStyles.poster}>
            <Image source={require('../../../assets/icon.png')} style={videoStyles.posterIcon} accessible={false} />
          </View>
        )}
      </View>
      {loading ? <Text accessibilityLiveRegion="polite" style={styles.message}>Loading video…</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.message}>{error}</Text> : null}
      <Text style={styles.message}>{clock(position)} / {clock(duration)}</Text>
      <View style={[styles.headerActions, { flexWrap: 'wrap' }]}>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => seek(-10)}>
          <Text style={styles.textButtonLabel}>−10 s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.textButton} disabled={pausing} onPress={session ? pause : play}>
          <Text style={styles.textButtonLabel}>{session ? 'Pause' : 'Play'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => seek(10)}>
          <Text style={styles.textButtonLabel}>+10 s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={changeMuted}>
          <Text style={styles.textButtonLabel}>{muted ? 'Unmute' : 'Mute'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Video settings" style={styles.textButton} onPress={() => setSettings(true)}>
          <Text style={styles.textButtonLabel}>Settings · {rate}×</Text>
        </Pressable>
      </View>
      <VideoSettings visible={settings} onClose={() => setSettings(false)} rate={rate} rates={rates}
        onRate={changeRate} muted={muted} onMute={changeMuted} />
    </>
  );
}

const videoStyles = StyleSheet.create({
  videoArea: { width: '100%', aspectRatio: 16 / 9, minHeight: 200, backgroundColor: colors.text, borderRadius: 24, overflow: 'hidden' },
  surface: { flex: 1 },
  poster: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, gap: 12 },
  posterIcon: { width: 56, height: 56, borderRadius: 12 },
});
