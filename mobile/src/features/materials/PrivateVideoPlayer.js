/* eslint-disable react-hooks/immutability -- Expo Video exposes its native player controls as writable properties. */
import { useEffect, useRef, useState } from 'react';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import VideoSettings from './VideoSettings';

const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];

function clock(seconds = 0) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export default function PrivateVideoPlayer({ url, resume, onProgress, onPlaybackChange, onError, externalSettingsOpen, onCloseExternalSettings }) {
  const [settings, setSettings] = useState(false);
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

  const changeSpeed = (speed) => {
    player.playbackRate = speed;
    onPlaybackChange({ playbackRate: player.playbackRate });
  };

  const duration = Math.max(1, player.duration || 0);
  const progressPct = Math.min(100, Math.round((currentTime / duration) * 100));
  const showSettings = settings || Boolean(externalSettingsOpen);

  return (
    <View style={local.wrap}>
      <View style={local.videoBox}>
        <VideoView
          player={player}
          nativeControls={false}
          contentFit="contain"
          style={local.video}
        />
      </View>

      <View style={local.transportPill}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back 10 seconds" style={local.transportBtn} onPress={() => skip(-10)}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#F8F9FF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <Path d="M3 3v5h5" />
          </Svg>
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause' : 'Play'} style={local.playBtn} onPress={() => (isPlaying ? player.pause() : player.play())}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="#001D31" stroke="#001D31" strokeWidth={1.5}>
            {isPlaying ? (
              <Path d="M8 5v14M16 5v14" strokeWidth={2.8} strokeLinecap="round" />
            ) : (
              <Polygon points="6 3 20 12 6 21 6 3" />
            )}
          </Svg>
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel="Forward 10 seconds" style={local.transportBtn} onPress={() => skip(10)}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#F8F9FF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <Path d="M21 3v5h-5" />
          </Svg>
        </Pressable>
      </View>

      <View style={local.scrubberWrap}>
        <View style={local.scrubberTrack}>
          <View style={[local.scrubberFill, { width: `${progressPct}%` }]} />
        </View>
        <View style={local.statusRow}>
          <Text accessibilityLiveRegion="polite" style={local.monoClock}>
            {status === 'loading' ? 'Loading video…' : `${clock(currentTime)} / ${clock(player.duration)}`}
          </Text>
          <Text style={local.monoAccent}>
            {playbackRate}× · {muted ? 'Muted' : 'Sound on'}
          </Text>
        </View>
      </View>

      <View style={local.summaryCard}>
        <View style={local.summaryCopy}>
          <Text style={local.monoAccent}>PLAYING FROM {clock(currentTime)}</Text>
          <Text style={local.summaryBody}>{playbackRate}× · {muted ? 'Sound muted' : 'Sound on'}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Video settings" style={local.settingsBtn} onPress={() => setSettings(true)}>
          <Text style={local.settingsBtnText}>Settings</Text>
        </Pressable>
      </View>

      <VideoSettings
        visible={showSettings}
        onClose={() => {
          setSettings(false);
          if (onCloseExternalSettings) onCloseExternalSettings();
        }}
        rate={playbackRate}
        rates={speeds}
        onRate={changeSpeed}
        muted={muted}
        onMute={toggleMute}
      />
    </View>
  );
}

const local = StyleSheet.create({
  wrap: { gap: 16 },
  videoBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.22)',
  },
  video: { width: '100%', height: '100%' },
  transportPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(11, 28, 48, 0.90)',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.24)',
  },
  transportBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  playBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#54B3F8', alignItems: 'center', justifyContent: 'center' },
  scrubberWrap: { gap: 6 },
  scrubberTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(248, 249, 255, 0.18)', overflow: 'hidden' },
  scrubberFill: { height: '100%', backgroundColor: '#54B3F8', borderRadius: 3 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  monoClock: { fontFamily: 'LumenMono', fontSize: 11, color: '#F8F9FF', fontVariant: ['tabular-nums'] },
  monoAccent: { fontFamily: 'LumenMono', fontSize: 11, color: '#93CCFF' },
  summaryCard: {
    borderRadius: 20,
    backgroundColor: '#0B1C30',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.22)',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryCopy: { flex: 1, gap: 2 },
  summaryBody: { fontFamily: 'LumenBody', fontSize: 13, color: '#F8F9FF' },
  settingsBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 9999,
    backgroundColor: '#031427',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.24)',
    justifyContent: 'center',
  },
  settingsBtnText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700', color: '#F8F9FF' },
});
