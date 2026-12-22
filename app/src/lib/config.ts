import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, type AppSettings } from '@prijavi/shared';

/** Supabase project details, set as environment variables at build time. */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const ANDROID_CLOUD_PROJECT_NUMBER = process.env.EXPO_PUBLIC_ANDROID_CLOUD_PROJECT_NUMBER ?? '';

const CACHE_KEY = 'settings.v1';
let current: AppSettings = DEFAULT_SETTINGS;

export function settings(): AppSettings {
  return current;
}

/**
 * Loads remote settings (recipients, thresholds) from the app_config table.
 * Order: last cached copy immediately, then the server copy when it arrives.
 * Unknown or wrongly typed fields are ignored, so a bad edit in the database
 * can't break the app.
 */
export async function loadSettings(): Promise<AppSettings> {
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) current = merge(JSON.parse(cached));
  } catch {
    // ignore a corrupt cache
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/app_config?key=eq.settings&select=value`, {
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    if (res.ok) {
      const rows = (await res.json()) as { value: Partial<AppSettings> }[];
      if (rows[0]?.value) {
        current = merge(rows[0].value);
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(rows[0].value));
      }
    }
  } catch {
    // offline: keep cached or default settings
  }
  return current;
}

function merge(remote: Partial<AppSettings>): AppSettings {
  const out: AppSettings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]) {
    const value = remote[key];
    const fallback = DEFAULT_SETTINGS[key];
    if (value === undefined || value === null) continue;
    if (Array.isArray(fallback)) {
      if (Array.isArray(value) && value.every((v) => typeof v === 'string' && v.includes('@'))) {
        (out as unknown as Record<string, unknown>)[key] = value;
      }
    } else if (typeof value === typeof fallback) {
      (out as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return out;
}
