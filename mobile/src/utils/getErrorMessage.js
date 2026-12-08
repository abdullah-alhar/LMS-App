export default function getErrorMessage(error, fallback) {
  if (error?.response?.status === 503 || error?.code === 'ERR_NETWORK' || error?.code === 'ECONNABORTED') {
    return 'Lumen could not reach the server. Check your connection and try again.';
  }
  const serverMessage = error?.response?.data?.message;
  if (serverMessage) return serverMessage;

  const detail = error?.message;
  return detail ? `${fallback}: ${detail}` : fallback;
}
