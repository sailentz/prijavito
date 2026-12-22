import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { S } from './strings';

/** Error with a Serbian message ready to show. */
export class ApiError extends Error {
  constructor(public code: string, message: string, public status = 0) {
    super(message);
  }
}

const MESSAGES: Record<string, string> = {
  outside_belgrade: S.errors.outside,
  mock_location: S.errors.mocked,
  rate_limit: S.errors.rateLimit,
  clock: S.errors.clock,
  integrity: S.errors.integrity,
};

async function call<T>(name: string, init: { method: 'GET' | 'POST'; body?: unknown; query?: string }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/${name}${init.query ?? ''}`, {
      method: init.method,
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError('network', S.errors.network);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const code = data.error ?? 'server_error';
    throw new ApiError(code, MESSAGES[code] ?? S.errors.generic, res.status);
  }
  return data;
}

export interface GeocodeResult {
  inside: boolean;
  street: string | null;
  housenumber: string | null;
  municipality: string | null;
}

export const geocode = (lat: number, lon: number) =>
  call<GeocodeResult>('geocode', { method: 'POST', body: { lat, lon } });

export interface RegisterInput {
  id: string;
  deviceKey: string;
  deviceTime: string;
  lat: number;
  lon: number;
  accuracy: number;
  heading: number | null;
  mocked: boolean;
  violation: string;
  photoHashes: string[];
  platform: 'ios' | 'android';
  integrity: { androidToken?: string; iosKeyId?: string; iosAssertion?: string };
}

export interface RegisterResult {
  id: string;
  registeredAt: string;
  editToken: string;
  street: string | null;
  housenumber: string | null;
  municipality: string | null;
}

export const registerReport = (input: RegisterInput) =>
  call<RegisterResult>('reports', { method: 'POST', body: input });

export const setReportStatus = (id: string, editToken: string, status: 'sent' | 'cancelled') =>
  call<{ ok: true }>('report-status', { method: 'POST', body: { id, editToken, status } });

export type FollowupAnswer = 'replied' | 'officer_came' | 'no_reply';

export const sendFollowup = (id: string, editToken: string, answer: FollowupAnswer) =>
  call<{ ok: true }>('report-followup', { method: 'POST', body: { id, editToken, answer } });

export const getChallenge = () => call<{ challenge: string }>('challenge', { method: 'POST' });

export const attestKey = (body: { deviceKey: string; keyId: string; attestation: string; challenge: string }) =>
  call<{ ok: true }>('attest', { method: 'POST', body });

export const forgetReports = (deviceKey: string, reports: { id: string; editToken: string }[]) =>
  call<{ deleted: number; detached: number }>('forget', { method: 'POST', body: { deviceKey, reports } });

export interface MunicipalityStat {
  month: string;
  municipality: string | null;
  reports: number;
  with_followup: number;
  answered: number;
  officer_came: number;
  no_reply: number;
}

/** Public statistics (48-hour delayed view), read with the anonymous key. */
export async function municipalityStats(): Promise<MunicipalityStat[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/public_municipality_stats?select=*&order=month.desc,reports.desc&limit=200`,
    { headers: { apikey: SUPABASE_ANON_KEY } },
  ).catch(() => null);
  if (!res || !res.ok) throw new ApiError('network', S.errors.network);
  return (await res.json()) as MunicipalityStat[];
}
