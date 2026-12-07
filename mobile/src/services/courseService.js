import api from './httpClient';

function coursePayload(fields, thumbnail) {
  if (!thumbnail) return fields;
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  body.append('thumbnail', thumbnail.file ?? {
    uri: thumbnail.uri,
    name: thumbnail.name,
    type: thumbnail.mimeType,
  });
  return body;
}

export const getCourses = () => api.get('/courses');
export const getMyCourses = () => api.get('/courses/my');
export const getCourse = (courseId) => api.get(`/courses/${courseId}`);
export const createCourse = (course, thumbnail) =>
  api.post('/courses', coursePayload(course, thumbnail), thumbnail ? { timeout: 60000 } : undefined);
export const updateCourse = (courseId, changes, thumbnail) =>
  api.patch(`/courses/${courseId}`, coursePayload(changes, thumbnail), thumbnail ? { timeout: 60000 } : undefined);
export const deleteCourse = (courseId) => api.delete(`/courses/${courseId}`);
export const enrolInCourse = (courseId, enrolKey) =>
  api.post(`/courses/${courseId}/enrol`, { enrolKey });
export const leaveCourse = (courseId) => api.delete(`/courses/${courseId}/enrol`);
export const getCourseStudents = (courseId) => api.get(`/courses/${courseId}/students`);
export const getCourseMaterials = (courseId) => api.get(`/courses/${courseId}/materials`);
export const addCourseMaterial = (courseId, material) =>
  api.post(`/courses/${courseId}/materials`, material);
export const deleteCourseMaterial = (courseId, materialId) =>
  api.delete(`/courses/${courseId}/materials/${materialId}`);
