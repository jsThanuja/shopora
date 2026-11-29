import { Platform } from 'react-native';

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const localHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const defaultApiUrl = process.env.NODE_ENV === 'production'
  ? 'https://shopora-backend-ky9c.onrender.com/api'
  : `http://${localHost}:5000/api`;
const API_URL = configuredUrl ?? defaultApiUrl;

type ApiOptions = RequestInit & { token?: string };

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, headers, ...requestOptions } = options;

  let response: Response;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...requestOptions,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('The server took too long to respond. Please try again in a moment.');
    }
    throw new Error('Cannot connect to the backend. Check your internet connection and try again.');
  } finally {
    clearTimeout(timeoutId);
  }

  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.message || 'Unable to complete the request.');
  }

  return payload as T;
}
