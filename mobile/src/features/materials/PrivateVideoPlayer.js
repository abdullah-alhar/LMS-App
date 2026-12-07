/* eslint-disable react-hooks/immutability -- Expo Video exposes its native player controls as writable properties. */
import { useEffect, useRef } from 'react';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Pressable, Text, View } from 'react-native';
import styles from '../../styles';

const speeds = [1, 1.25, 1.5, 2, 0.75];

function clock(seconds = 0) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export default function PrivateVideoPlayer({ url, resume, onProgress, onPlaybackChange, onError }) {
  const player = useVideoPlayer({ uri: url, contentType: 'hls' }, (instance) => {
    instance.timeUpdateEventInterval = 0.5;
    instance.allowsExternalPlayback = false;
    instance.staysActiveInBackground = false;
  });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { currentTime } = useEvent(player, 'timeUpdate', { currentTime: player.currentTime });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  const { playbackRate } = useEvent(player, 'playbackRateChange', { playbackRate: player.playbackRate });
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  const restored = useRef(false);
  useEffect(() => {
    if (status !== 'readyToPlay' || restored.current) return;
    restored.current = true;
    player.currentTime = Math.min(resume.currentTime, player.duration);
    player.muted = resume.muted;
    player.playbackRate = resume.playbackRate;
    if (resume.playing) player.play();
  }, [player, resume, status]);
  useEventListener(player, 'playingChange', (event) => onPlaybackChange({ playing: event.isPlaying }));
  useEventListener(player, 'timeUpdate', (event) => onProgress(event.currentTime));
  useEventListener(player, 'statusChange', (event) => {
    if (event.status === 'error') onError();
  });

  const skip = (seconds) => {
    player.currentTime = Math.min(player.duration, Math.max(0, player.currentTime + seconds));
  };

  const toggleMute = () => {
    player.muted = !player.muted;
    onPlaybackChange({ muted: player.muted });
  };

  const changeSpeed = () => {
    const next = (speeds.indexOf(player.playbackRate) + 1) % speeds.length;
    player.playbackRate = speeds[next];
    onPlaybackChange({ playbackRate: player.playbackRate });
  };

  return (
    <View>
      <VideoView
        player={player}
        nativeControls={false}
        contentFit="contain"
        style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' }}
      />
      <Text accessibilityLiveRegion="polite" style={styles.message}>
        {status === 'loading' ? 'Loading video…' : `${clock(currentTime)} / ${clock(player.duration)}`}
      </Text>
      <View style={[styles.headerActions, { flexWrap: 'wrap' }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back 10 seconds" style={styles.textButton} onPress={() => skip(-10)}>
          <Text style={styles.textButtonLabel}>−10 s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => isPlaying ? player.pause() : player.play()}>
          <Text style={styles.textButtonLabel}>{isPlaying ? 'Pause' : 'Play'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Forward 10 seconds" style={styles.textButton} onPress={() => skip(10)}>
          <Text style={styles.textButtonLabel}>+10 s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={toggleMute}>
          <Text style={styles.textButtonLabel}>{muted ? 'Unmute' : 'Mute'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Playback speed ${playbackRate} times. Change speed`} style={styles.textButton} onPress={changeSpeed}>
          <Text style={styles.textButtonLabel}>{playbackRate}×</Text>
        </Pressable>
      </View>
    </View>
  );
}
