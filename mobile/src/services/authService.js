import api from './httpClient';
import imageFormData from './imageFormData';

export const login = (credentials) => api.post('/auth/login', credentials);

export const register = (account) => api.post('/auth/register', account);

export const getCurrentUser = () => api.get('/auth/me');

export const updateProfile = (fields, avatar) =>
  avatar
    ? api.patch('/auth/me', imageFormData(fields, 'avatar', avatar), { timeout: 60000 })
    : api.patch('/auth/me', fields);

export const changePassword = (currentPassword, newPassword) =>
  api.patch('/auth/me/password', { currentPassword, newPassword });

export const requestPasswordReset = (email) => api.post('/auth/forgot-password', { email });
export const resetPassword = (code, password) => api.post('/auth/reset-password', { code, password });
