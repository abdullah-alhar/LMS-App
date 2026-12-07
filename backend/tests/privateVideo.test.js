const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync } = require('node:crypto');
const jwt = require('jsonwebtoken');
const Course = require('../models/Course');
const Enrolment = require('../models/Enrolment');
const Material = require('../models/Material');
const { createPlaybackSession, createVideoUpload } = require('../utils/muxVideo');
const { getPrivateVideoPlayback } = require('../controllers/privateVideoController');

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const privateKey = keys.privateKey.export({ format: 'pem', type: 'pkcs8' });
process.env.MUX_SIGNING_KEY_ID = 'test-key';
process.env.MUX_SIGNING_PRIVATE_KEY = Buffer.from(privateKey).toString('base64');
process.env.MUX_TOKEN_ID = 'test-token';
process.env.MUX_TOKEN_SECRET = 'test-secret';

const request = {
  params: { id: 'course-a', materialId: 'lesson-a' },
  user: { role: 'student', _id: 'student-a' },
};
const course = { _id: 'course-a', lecturer: { equals: () => false } };
const response = () => ({
  code: 200,
  headers: {},
  set(key, value) { this.headers[key] = value; },
  status(code) { this.code = code; return this; },
  json(body) { this.body = body; },
});

test('tokens are signed for one video, use the video audience and expire in ten minutes', () => {
  const { url, expiresAt } = createPlaybackSession('playback-a');
  const source = new URL(url);
  assert.equal(source.origin, 'https://stream.mux.com');
  assert.equal(source.pathname, '/playback-a.m3u8');
  const token = source.searchParams.get('token');
  const verification = { algorithms: ['RS256'], audience: 'v', subject: 'playback-a' };
  const claims = jwt.verify(token, keys.publicKey, verification);
  assert.equal(jwt.decode(token, { complete: true }).header.kid, 'test-key');
  assert.equal(claims.exp * 1000, expiresAt);
  assert.ok(expiresAt - Date.now() <= 600000);
  assert.ok(expiresAt - Date.now() > 590000);
  assert.throws(() => jwt.verify(token, keys.publicKey, { ...verification, subject: 'playback-b' }));
  assert.throws(() => jwt.verify(token, keys.publicKey, { ...verification, clockTimestamp: claims.exp }), /expired/);
});

test('direct uploads request only signed playback', async (t) => {
  t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.mux.com/video/v1/uploads');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body).new_asset_settings.playback_policies, ['signed']);
    return Response.json({ data: { id: 'upload-a', url: 'https://example.test/upload' } });
  });
  assert.equal((await createVideoUpload()).id, 'upload-a');
});

test('unenrolled students are denied before a material or provider is queried', async (t) => {
  t.mock.method(Course, 'findById', async () => course);
  t.mock.method(Enrolment, 'exists', async () => null);
  t.mock.method(Material, 'findOne', () => assert.fail('Unexpected material lookup'));
  const res = response();
  await getPrivateVideoPlayback(request, res);
  assert.equal(res.code, 403);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
});

test('enrolled students receive a fresh playback URL for the requested course and material', async (t) => {
  t.mock.method(Course, 'findById', async () => course);
  t.mock.method(Enrolment, 'exists', async () => ({ _id: 'enrollment' }));
  t.mock.method(Material, 'findOne', async (query) => {
    assert.deepEqual(query, { _id: 'lesson-a', course: 'course-a', type: 'private-video' });
    return { muxPlaybackId: 'playback-a' };
  });
  const res = response();
  await getPrivateVideoPlayback(request, res);
  assert.equal(res.code, 200);
  assert.equal(new URL(res.body.url).pathname, '/playback-a.m3u8');
});

test('the endpoint reports processing and rejects an asset with public playback enabled', async (t) => {
  t.mock.method(Course, 'findById', async () => course);
  t.mock.method(Enrolment, 'exists', async () => ({ _id: 'enrollment' }));
  const material = { muxAssetId: 'asset-a', save: async () => {} };
  t.mock.method(Material, 'findOne', async () => material);
  let asset = { status: 'preparing' };
  t.mock.method(global, 'fetch', async () => Response.json({ data: asset }));
  const processing = response();
  await getPrivateVideoPlayback(request, processing);
  assert.equal(processing.code, 202);
  asset = { status: 'ready', playback_ids: [{ policy: 'signed', id: 'signed-a' }, { policy: 'public', id: 'public-a' }] };
  const publicAsset = response();
  await getPrivateVideoPlayback(request, publicAsset);
  assert.equal(publicAsset.code, 502);
  assert.equal(material.muxPlaybackId, undefined);
});
