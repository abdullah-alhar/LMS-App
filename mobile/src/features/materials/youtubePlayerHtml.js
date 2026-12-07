const failureMessages = {
  2: 'This video link is invalid.',
  5: 'This video could not play on this device.',
  100: 'This video is no longer available.',
  101: 'The video owner has disabled embedded playback.',
  150: 'The video owner has disabled embedded playback.',
  153: 'The video provider could not identify this app. Reload and try again.',
};

export function youtubeEmbed(id, origin, position = 0) {
  const playerVars = {
    controls: 0,
    fs: 0,
    disablekb: 1,
    rel: 0,
    iv_load_policy: 3,
    playsinline: 1,
    cc_load_policy: 0,
    enablejsapi: 1,
    origin,
    start: Math.floor(position),
  };
  const params = new URLSearchParams(playerVars);
  return { url: `https://www.youtube-nocookie.com/embed/${id}?${params}`, playerVars };
}

export default function youtubePlayerHtml({ url, playerVars }, { position, muted, rate }) {
  const embed = url.replace(/&/g, '&amp;');
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://www.youtube.com https://s.ytimg.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com; style-src 'unsafe-inline'">
<style>
  html, body, iframe { margin: 0; width: 100%; height: 100%; background: #000; }
  iframe { display: block; border: 0; }
</style>
<iframe id="video" title="Course video" src="${embed}" allow="autoplay; encrypted-media" ></iframe>
<script>
  const send = (type, data = {}) => window.ReactNativeWebView?.postMessage(JSON.stringify({ type, ...data }));
  const errors = ${JSON.stringify(failureMessages)};
  let player;
  let ready = false;
  let hasPlayed = false;
  let timer;
  const connectionError = (message) => navigator.onLine === false ? 'No internet connection.' : message;
  const timeout = setTimeout(() => fail(connectionError('The player took too long to start.')), 15000);
  window.addEventListener('offline', () => fail('No internet connection.'));

  function fail(message) {
    clearInterval(timer);
    clearTimeout(timeout);
    send('error', { message });
  }

  function sendProgress() {
    if (hasPlayed) send('progress', {
      position: player.getCurrentTime(),
      duration: player.getDuration(),
    });
  }

  window.lmsPlayer = {
    pause() {
      const position = ready && hasPlayed ? player.getCurrentTime() : null;
      if (ready) player.pauseVideo();
      send('paused', { position });
    },
    seek(position) {
      if (ready) player.seekTo(position, true);
    },
    mute(muted) {
      if (ready) {
        if (muted) player.mute();
        else player.unMute();
      }
    },
    speed(rate) {
      if (ready) player.setPlaybackRate(rate);
    },
  };

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('video', {
      playerVars: ${JSON.stringify(playerVars)},
      events: {
        onReady() {
          ready = true;
          if (${JSON.stringify(muted)}) player.mute();
          player.setPlaybackRate(${JSON.stringify(rate)});
          if (${JSON.stringify(position)} > 0) player.seekTo(${JSON.stringify(position)}, true);
          send('ready', { duration: player.getDuration(), rates: player.getAvailablePlaybackRates() });
          const frame = player.getIframe().getBoundingClientRect();
          const visibleHeight = Math.min(frame.bottom, window.innerHeight) - Math.max(frame.top, 0);
          if (!document.hidden && frame.height > 0 && visibleHeight > frame.height / 2) player.playVideo();
          timer = setInterval(sendProgress, 500);
        },
        onStateChange(event) {
          if (event.data === 1) {
            clearTimeout(timeout);
            if (!hasPlayed) send('playing');
            hasPlayed = true;
          } else if (event.data === 0) {
            clearInterval(timer);
            send('ended');
          } else if (event.data === 2 && hasPlayed) {
            send('paused', { position: player.getCurrentTime() });
          }
        },
        onAutoplayBlocked() { fail(connectionError('Playback did not start. Press Play to try again.')); },
        onError(event) { fail(connectionError(errors[event.data] || 'This video could not be played.')); }
      }
    });
  };

  const script = document.createElement('script');
  script.src = 'https://www.youtube.com/iframe_api';
  script.onerror = () => fail(connectionError('Could not load the video player. Check your connection.'));
  document.head.append(script);
</script>
</html>`;
}
