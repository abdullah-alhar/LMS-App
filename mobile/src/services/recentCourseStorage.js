import * as SecureStore from 'expo-secure-store';

const key = (accountId) => `recent-course.${accountId}`;

export const getRecentCourse = (accountId) => SecureStore.getItemAsync(key(accountId));
export const saveRecentCourse = (accountId, courseId) => SecureStore.setItemAsync(key(accountId), courseId);
