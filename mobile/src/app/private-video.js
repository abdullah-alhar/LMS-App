import ThemeSwitch from '../components/ThemeSwitch';
import { useLumenColors } from '../styles';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import PrivateVideoPlayer from '../features/materials/PrivateVideoPlayer';
import { getPrivatePlayback } from '../services/privateVideoService';
import getErrorMessage from '../utils/getErrorMessage';
import getRouteParam from '../utils/getRouteParam';

const initialPlayback = { currentTime: 0, playing: false, muted: false, playbackRate: 1 };

export default function PrivateVideoScreen() {
  const colors = useLumenColors();
  const local = useMemo(() => makeStyles(colors), [colors]);
  const params = useLocalSearchParams();
  const courseId = getRouteParam(params.courseId);
  const materialId = getRouteParam(params.materialId);
  const title = getRouteParam(params.title);
  const progress = useRef(null);
  progress.current ??= { ...initialPlayback };
  const [playback, setPlayback] = useState(null);
  const [message, setMessage] = useState('Loading video…');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    let processingChecks = 0;

    const load = async () => {
      try {
        const { data, status } = await getPrivatePlayback(courseId, materialId, controller.signal);
        if (controller.signal.aborted) return;
        if (status === 202) {
          if (++processingChecks >= 8) {
            setPlayback(null);
            setError('This video is still processing. Try again in a moment.');
            return;
          }
          setMessage(data.message);
          timer = setTimeout(load, 8000);
          return;
        }
        processingChecks = 0;
        setPlayback({ ...data, resume: { ...progress.current } });
        const refreshIn = Math.max(1000, data.expiresAt - Date.now() - 30000);
        timer = setTimeout(load, refreshIn);
      } catch (err) {
        if (controller.signal.aborted) return;
        setPlayback(null);
        setError(getErrorMessage(err, 'Could not load the video'));
      }
    };
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [courseId, materialId, attempt]);

  const retry = () => {
    setError('');
    setMessage('Loading video…');
    setPlayback(null);
    setAttempt((count) => count + 1);
  };

  return (
    <View style={local.screen}>
      <View style={local.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={local.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
            <Path d="m15 18-6-6 6-6" />
          </Svg>
        </Pressable>

        <View style={local.titleWrap}>
          <Text style={local.eyebrow}>IN-APP PLAYER</Text>
          <Text accessibilityRole="header" numberOfLines={1} style={local.title}>
            {title || 'Course video'}
          </Text>
        </View>

        <ThemeSwitch />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open video settings"
          disabled={!playback}
          onPress={() => setSettingsOpen(true)}
          style={[local.gearBtn, !playback && { opacity: 0.45 }]}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#001D31" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <Circle cx={12} cy={12} r={3} />
          </Svg>
        </Pressable>
      </View>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : playback ? (
        <ScrollView contentContainerStyle={local.scrollContent}>
          <PrivateVideoPlayer
            key={playback.expiresAt}
            url={playback.url}
            resume={playback.resume}
            externalSettingsOpen={settingsOpen}
            onCloseExternalSettings={() => setSettingsOpen(false)}
            onProgress={(currentTime) => { progress.current.currentTime = currentTime; }}
            onPlaybackChange={(changes) => { Object.assign(progress.current, changes); }}
            onError={() => {
              if (Date.now() >= playback.expiresAt - 30000) retry();
              else setError('Could not play the video. Try again.');
            }}
          />
        </ScrollView>
      ) : (
        <View style={local.loadingWrap}>
          <Text accessibilityLiveRegion="polite" style={local.loadingMsg}>{message}</Text>
          <ContentSkeleton count={1} />
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page, paddingHorizontal: 20, paddingTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1, alignItems: 'center', minWidth: 0 },
  eyebrow: { fontFamily: 'LumenMono', fontSize: 10, letterSpacing: 0.6, color: colors.primary },
  title: { fontFamily: 'LumenDisplay', fontSize: 17, color: colors.text },
  gearBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#54B3F8', alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 32 },
  loadingWrap: { gap: 14, paddingTop: 8 },
  loadingMsg: { fontFamily: 'LumenMono', fontSize: 12, color: colors.mutedText, textAlign: 'center' },
});
