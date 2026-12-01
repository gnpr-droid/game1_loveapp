import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { AnalyzeRequest, AnalyzeResponse } from './types';

const BACKEND_PORT = 8080;

/**
 * Resolves the Go backend URL.
 *  1. EXPO_PUBLIC_API_URL wins if set (use this for a deployed server).
 *  2. In dev, reuse the IP of the machine running Metro, so a physical
 *     phone on the same Wi-Fi can reach the server.
 *  3. Fall back to the emulator/simulator loopback address.
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.20:8081"
  const host = hostUri?.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:${BACKEND_PORT}`;
  }

  // Android emulators reach the host machine via 10.0.2.2
  const loopback = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${loopback}:${BACKEND_PORT}`;
}

export const API_BASE_URL = resolveBaseUrl();

export class ApiError extends Error {}

export async function analyze(req: AnalyzeRequest): Promise<AnalyzeResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
  } catch {
    throw new ApiError(
      `Can't reach the oracle at ${API_BASE_URL}. Is the Go server running, and is your phone on the same network?`,
    );
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.error ?? `Server error (${res.status})`);
  }
  return res.json();
}
