import Constants from 'expo-constants';

const API_PORT = 5000;

/**
 * Uses EXPO_PUBLIC_API_URL when it is set. During development it falls back to the
 * computer that runs Expo, so a phone on the same Wi-Fi works without setup.
 */
function resolveApiUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:${API_PORT}`;
}

export const API_URL = resolveApiUrl();
