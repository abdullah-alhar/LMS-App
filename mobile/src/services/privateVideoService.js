import { File } from 'expo-file-system';
import api from './httpClient';
import { deleteCourseMaterial } from './courseService';

export async function uploadPrivateVideo(courseId, title, asset, onProgress, moduleTitle) {
  const { data } = await api.post(`/courses/${courseId}/private-videos`, { title, moduleTitle });
  try {
    const response = await new File(asset.uri).upload(data.uploadUrl, {
      httpMethod: 'PUT',
      headers: { 'Content-Type': asset.mimeType || 'application/octet-stream' },
      onProgress: ({ bytesSent, totalBytes }) => {
        if (totalBytes > 0) onProgress(Math.round(100 * bytesSent / totalBytes));
      },
    });
    if (response.status < 200 || response.status >= 300) throw new Error('The video host rejected the upload.');
  } catch (err) {
    // Upload completion can be ambiguous after a connection failure. Keep the record
    // if cleanup fails so a course manager can inspect or remove it from Materials.
    await deleteCourseMaterial(courseId, data.materialId).catch(() => {
      throw new Error('The upload failed and could not be cleaned up. Check the video in Materials.');
    });
    throw err;
  }
}

export const getPrivatePlayback = (courseId, materialId, signal) =>
  api.get(`/courses/${courseId}/materials/${materialId}/playback`, { signal, timeout: 20000 });
