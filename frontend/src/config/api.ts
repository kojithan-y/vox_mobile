/**
 * Backend API URL.
 *
 * Android emulator: use http://10.0.2.2:3000
 * Physical device: use your computer's LAN IP, e.g. http://192.168.1.5:3000
 * iOS simulator: http://localhost:3000
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const API_KEY = process.env.EXPO_PUBLIC_API_KEY ?? '';
