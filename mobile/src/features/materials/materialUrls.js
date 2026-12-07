const videoIdPattern = /^[\w-]{11}$/;
const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
const embedHosts = new Set(['www.youtube-nocookie.com', 'youtube-nocookie.com']);

export function webUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function youtubeVideoId(value) {
  const url = webUrl(value);
  if (!url || url.port) return null;

  const [, route, id, extra] = url.pathname.split('/');
  let candidate = null;
  if (url.hostname === 'youtu.be' && !id) {
    candidate = route;
  } else if (youtubeHosts.has(url.hostname)) {
    if (url.pathname === '/watch') candidate = url.searchParams.get('v');
    if (['embed', 'shorts', 'live'].includes(route) && !extra) candidate = id;
  } else if (embedHosts.has(url.hostname) && route === 'embed' && !extra) {
    candidate = id;
  }

  return typeof candidate === 'string' && videoIdPattern.test(candidate) ? candidate : null;
}
