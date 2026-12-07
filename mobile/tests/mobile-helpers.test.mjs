import assert from 'node:assert/strict';
import test from 'node:test';
import getRouteParam from '../src/utils/getRouteParam.js';
import getErrorMessage from '../src/utils/getErrorMessage.js';
import { isCourseManager } from '../src/features/courses/courseAccess.js';
import { documentEndpoint, isPdf } from '../src/features/documents/documentPaths.js';
import { webUrl, youtubeVideoId } from '../src/features/materials/materialUrls.js';

test('route params use the first value when Expo Router returns an array', () => {
  assert.equal(getRouteParam(['course-1', 'ignored']), 'course-1');
});

test('route params preserve a single string or missing value', () => {
  assert.equal(getRouteParam('course-1'), 'course-1');
  assert.equal(getRouteParam(undefined), undefined);
});

test('course manager access is limited to the course lecturer or an admin', () => {
  const course = { lecturer: { _id: 'lecturer-1' } };

  assert.equal(isCourseManager(course, { _id: 'lecturer-1', role: 'lecturer' }), true);
  assert.equal(isCourseManager(course, { _id: 'admin-1', role: 'admin' }), true);
  assert.equal(isCourseManager(course, { _id: 'student-1', role: 'student' }), false);
});

test('API errors prefer the server message and otherwise use a useful fallback', () => {
  assert.equal(getErrorMessage({ response: { data: { message: 'Wrong key' } } }, 'Could not enrol'), 'Wrong key');
  assert.equal(getErrorMessage({ message: 'offline' }, 'Could not enrol'), 'Could not enrol: offline');
  assert.equal(getErrorMessage({}, 'Could not enrol'), 'Could not enrol');
});

test('file actions request only the LMS material and submission endpoints', () => {
  const id = 'a'.repeat(24);
  const courseId = 'b'.repeat(24);
  assert.equal(documentEndpoint({ kind: 'material', id, courseId }), `/courses/${courseId}/materials/${id}/file`);
  assert.equal(documentEndpoint({ kind: 'submission', id }), `/assignments/submissions/${id}/file`);
  assert.throws(() => documentEndpoint({ kind: 'submission', id: 'https://example.test/file.pdf' }));
  assert.throws(() => documentEndpoint({ kind: 'material', id }));
});

test('PDF preview is offered only for PDF filenames', () => {
  assert.equal(isPdf('Program Transfer Form.PDF'), true);
  assert.equal(isPdf('Transfer Form.docx'), false);
  assert.equal(isPdf('Transfer Form.pdf.pptx'), false);
});

test('YouTube materials accept known video URLs and reject lookalike hosts', () => {
  const id = 'abcdefghijk';
  for (const url of [
    `https://www.youtube.com/watch?list=example&v=${id}`,
    `https://youtu.be/${id}?si=example`,
    `https://m.youtube.com/shorts/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
  ]) assert.equal(youtubeVideoId(url), id);

  assert.equal(youtubeVideoId(`https://youtube.com.example/watch?v=${id}`), null);
  assert.equal(youtubeVideoId('https://youtube.com/watch?v=too-short'), null);
  assert.equal(youtubeVideoId(`https://youtube.com/shorts/${id}/extra`), null);
});

test('the course browser accepts web addresses without embedded credentials', () => {
  assert.equal(webUrl('https://example.test/path')?.hostname, 'example.test');
  assert.equal(webUrl('http://example.test/path')?.protocol, 'http:');
  assert.equal(webUrl('javascript:alert(1)'), null);
  assert.equal(webUrl('file:///private/document.pdf'), null);
  assert.equal(webUrl('https://name:pass@example.test'), null);
});
