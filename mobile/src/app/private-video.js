import { useEffect, useRef, useState } from 'react';
import { ScrollView, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import ErrorState from '../components/ErrorState';
import PrivateVideoPlayer from '../features/materials/PrivateVideoPlayer';
import { getPrivatePlayback } from '../services/privateVideoService';
import getErrorMessage from '../utils/getErrorMessage';
import getRouteParam from '../utils/getRouteParam';
import styles from '../styles';

const initialPlayback = { currentTime: 0, playing: false, muted: false, playbackRate: 1 };

export default function PrivateVideoScreen() {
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

  useEffect(() => {
    const controller = new AbortController();
    let timer;

    const load = async () => {
      try {
        const { data, status } = await getPrivatePlayback(courseId, materialId, controller.signal);
        if (controller.signal.aborted) return;
        if (status === 202) {
          setMessage(data.message);
          timer = setTimeout(load, 8000);
          return;
        }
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
    <View style={styles.dashboardPage}>
      <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => (
        router.canGoBack() ? router.back() : router.replace('/home')
      )}>
        <Text style={styles.textButtonLabel}>‹ Back</Text>
      </Pressable>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title || 'Course video'}</Text>
      {error ? <ErrorState message={error} onRetry={retry} /> : playback ? (
        <ScrollView>
          <PrivateVideoPlayer
            key={playback.expiresAt}
            url={playback.url}
            resume={playback.resume}
            onProgress={(currentTime) => { progress.current.currentTime = currentTime; }}
            onPlaybackChange={(changes) => { Object.assign(progress.current, changes); }}
            onError={() => {
              if (Date.now() >= playback.expiresAt - 30000) retry();
              else setError('Could not play the video. Try again.');
            }}
          />
        </ScrollView>
      ) : <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
    </View>
  );
}
