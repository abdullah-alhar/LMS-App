import * as SecureStore from 'expo-secure-store';

const SESSION_TOKEN_KEY = 'token';

export async function getSession() {
  const stored = await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
  if (!stored) return null;
  return stored.startsWith('{') ? JSON.parse(stored) : { token: stored };
}

export const getSessionToken = async () => (await getSession())?.token ?? null;

export const saveSessionToken = (token, userId) =>
  SecureStore.setItemAsync(SESSION_TOKEN_KEY, JSON.stringify({ token, userId }));

export const clearSessionToken = () =>
  SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
