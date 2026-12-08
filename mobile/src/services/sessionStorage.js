import * as SecureStore from 'expo-secure-store';

const SESSION_TOKEN_KEY = 'token';

export async function getSession() {
  const stored = await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
  if (!stored) return null;
  if (!stored.startsWith('{')) return { token: stored };
  try {
    const session = JSON.parse(stored);
    if (typeof session.token === 'string' && session.token) return session;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  await clearSessionToken();
  return null;
}

export const getSessionToken = async () => (await getSession())?.token ?? null;

export const saveSessionToken = (token, userId) =>
  SecureStore.setItemAsync(SESSION_TOKEN_KEY, JSON.stringify({ token, userId }));

export const clearSessionToken = () =>
  SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
