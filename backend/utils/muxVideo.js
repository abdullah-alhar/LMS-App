const jwt = require('jsonwebtoken');

const playbackLifetimeSeconds = 10 * 60;

function providerError(message, statusCode) {
  return Object.assign(new Error(message), { statusCode });
}

async function muxRequest(path, { method = 'GET', body, allowMissing = false } = {}) {
  const { MUX_TOKEN_ID, MUX_TOKEN_SECRET } = process.env;
  if (!MUX_TOKEN_ID || !MUX_TOKEN_SECRET) throw providerError('Private video hosting is not configured', 503);

  const authorization = Buffer.from(`${MUX_TOKEN_ID}:${MUX_TOKEN_SECRET}`).toString('base64');
  let response;
  try {
    response = await fetch(`https://api.mux.com/video/v1${path}`, {
      method,
      headers: { Authorization: `Basic ${authorization}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw providerError('Could not reach the video host', 502);
  }
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw providerError('The video host could not complete the request', 502);
  if (response.status === 204) return null;
  return (await response.json()).data;
}

function createVideoUpload() {
  // Check signing configuration before accepting an upload that would otherwise remain unplayable.
  if (!process.env.MUX_SIGNING_KEY_ID || !process.env.MUX_SIGNING_PRIVATE_KEY) {
    throw providerError('Private video playback is not configured', 503);
  }
  return muxRequest('/uploads', {
    method: 'POST',
    body: { timeout: 3600, new_asset_settings: { playback_policies: ['signed'], video_quality: 'basic' } },
  });
}

function getVideoUpload(id) {
  return muxRequest(`/uploads/${encodeURIComponent(id)}`);
}

function getVideoAsset(id) {
  return muxRequest(`/assets/${encodeURIComponent(id)}`);
}

async function deletePrivateVideo(material) {
  if (!material.muxUploadId && !material.muxAssetId) return;
  let assetId = material.muxAssetId;
  if (!assetId) {
    const path = `/uploads/${encodeURIComponent(material.muxUploadId)}`;
    const upload = await muxRequest(path, { allowMissing: true });
    assetId = upload?.asset_id;
    if (upload?.status === 'waiting') {
      await muxRequest(`${path}/cancel`, { method: 'PUT', allowMissing: true });
    }
  }
  if (assetId) await muxRequest(`/assets/${encodeURIComponent(assetId)}`, { method: 'DELETE', allowMissing: true });
}

function createPlaybackSession(playbackId) {
  const { MUX_SIGNING_KEY_ID, MUX_SIGNING_PRIVATE_KEY } = process.env;
  if (!MUX_SIGNING_KEY_ID || !MUX_SIGNING_PRIVATE_KEY) {
    throw providerError('Private video playback is not configured', 503);
  }
  const expiresAt = Math.floor(Date.now() / 1000) + playbackLifetimeSeconds;
  let token;
  try {
    token = jwt.sign(
      { sub: playbackId, aud: 'v', exp: expiresAt },
      Buffer.from(MUX_SIGNING_PRIVATE_KEY, 'base64'),
      { algorithm: 'RS256', keyid: MUX_SIGNING_KEY_ID, noTimestamp: true },
    );
  } catch {
    throw providerError('Private video signing is misconfigured', 503);
  }
  return {
    url: `https://stream.mux.com/${encodeURIComponent(playbackId)}.m3u8?token=${token}`,
    expiresAt: expiresAt * 1000,
  };
}

module.exports = { createVideoUpload, getVideoUpload, getVideoAsset, deletePrivateVideo, createPlaybackSession };
