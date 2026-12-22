// Public data, read in the browser with the anonymous key. Only the
// 48-hour-delayed views are readable with this key.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** App store links; leave empty until the apps are published. */
export const STORE_LINKS = {
  ios: process.env.NEXT_PUBLIC_APP_STORE_URL ?? '',
  android: process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? '',
};

const headers = () => ({ apikey: SUPABASE_ANON_KEY });

async function rest<T>(path: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export interface Segment {
  street_osm_id: number;
  street_name: string | null;
  municipality: string | null;
  reports: number;
  serious_reports: number;
  geometry: { type: 'LineString'; coordinates: [number, number][] } | null;
}

export interface MunicipalityStat {
  month: string;
  municipality: string | null;
  reports: number;
  with_followup: number;
  answered: number;
  officer_came: number;
  no_reply: number;
}

export interface Hotspot {
  street_osm_id: number;
  street_name: string | null;
  municipality: string | null;
  reports: number;
}

export interface PublicReport {
  street_osm_id: number | null;
  street_name: string | null;
  municipality: string | null;
  violation_type: string;
  serious: boolean;
  hour: string;
  followup: string;
}

export const getSegments = () => rest<Segment[]>('public_segments?select=*');
export const getStats = () => rest<MunicipalityStat[]>('public_municipality_stats?select=*&order=month.desc,reports.desc');
export const getHotspots = () => rest<Hotspot[]>('public_hotspots?select=*');

/** All public reports, newest first, fetched in pages of 1000. */
export async function getAllReports(): Promise<PublicReport[]> {
  const out: PublicReport[] = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await rest<PublicReport[]>(`public_reports?select=*&order=hour.desc&limit=1000&offset=${offset}`);
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

export interface Verification {
  id: string;
  registeredAt: string;
  municipality: string | null;
  photoCount: number;
  photoHashes: string[];
  sent: boolean;
  deviceVerified: boolean;
}

export async function verify(id: string): Promise<Verification | null> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/verify?id=${encodeURIComponent(id)}`, { headers: headers() });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Verification;
}
