const objectIdPattern = /^[a-f0-9]{24}$/i;

export function isObjectId(value) {
  return typeof value === 'string' && objectIdPattern.test(value);
}

export function documentEndpoint({ kind, id, courseId }) {
  if (isObjectId(id)) {
    if (kind === 'material' && isObjectId(courseId)) return `/courses/${courseId}/materials/${id}/file`;
    if (kind === 'submission') return `/assignments/submissions/${id}/file`;
  }
  throw new Error('This document could not be identified.');
}

export const isPdf = (name) => typeof name === 'string' && /\.pdf$/i.test(name);
