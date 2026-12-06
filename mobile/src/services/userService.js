import api from './httpClient';

export const getUsers = () => api.get('/users');
export const getUser = (id) => api.get(`/users/${id}`);
export const createUser = (account) => api.post('/users', account);
export const updateUser = (id, changes) => api.patch(`/users/${id}`, changes);

export const getPendingLecturers = () => api.get('/users/pending-lecturers');
export const approveLecturer = (lecturerId) => api.put(`/users/approve-lecturer/${lecturerId}`);
