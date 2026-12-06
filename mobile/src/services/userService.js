import api from './httpClient';

export const getPendingLecturers = () => api.get('/users/pending-lecturers');
export const approveLecturer = (lecturerId) => api.put(`/users/approve-lecturer/${lecturerId}`);
