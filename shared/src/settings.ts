/**
 * Default settings. The live values come from the `app_config` table in the
 * database (remote config), so recipients and thresholds can change without an
 * app update. These defaults are used when the server can't be reached, and
 * they seed the database in the first migration.
 */
export interface AppSettings {
  /** Main recipient of every report */
  to: string[];
  /** Copy recipients of every report */
  cc: string[];
  /** Phone number offered for serious violations */
  policePhone: string;
  /** Maximum photos per report */
  maxPhotos: number;
  /** Warn before sending when the first photo is older than this */
  staleMinutes: number;
  /** Required GPS accuracy, metres */
  maxAccuracyMeters: number;
  /** All photos of one report must be within this time span... */
  photoWindowMinutes: number;
  /** ...and within this distance of each other, metres */
  photoMaxSpreadMeters: number;
  /** Follow-up question after a sent report, hours */
  followupHours: number;
  /** Public data delay, hours (also enforced in the database views) */
  publishDelayHours: number;
  /** Long side of attached photos, pixels */
  photoLongSide: number;
  /** JPEG quality of attached photos, 0–100 */
  photoQuality: number;
  /** Public website */
  websiteUrl: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  to: ['servisnicentar@beograd.gov.rs'],
  cc: ['inspekcija@beograd.gov.rs'],
  policePhone: '192',
  maxPhotos: 4,
  staleMinutes: 15,
  maxAccuracyMeters: 30,
  photoWindowMinutes: 10,
  photoMaxSpreadMeters: 100,
  followupHours: 72,
  publishDelayHours: 48,
  photoLongSide: 1600,
  photoQuality: 80,
  websiteUrl: 'https://prijavi.to',
};

/** Public source code (AGPL-3.0 requires offering it to every user). */
export const SOURCE_URL = 'https://github.com/sailentz/prijavito';

/** Thresholds used by the operator tools (accountability loop). */
export const OPERATOR_THRESHOLDS = {
  /** A street segment with this many sent reports... */
  hotspotReports: 10,
  /** ...within this many days gets a structural-fix letter */
  hotspotDays: 30,
  /** Quarterly Ombudsman complaint when the no-reply share is above this */
  ombudsmanNoReplyShare: 0.5,
  /** Reports per device per hour accepted by the server */
  rateLimitPerHour: 20,
} as const;

/** Rough bounding box of the City of Belgrade (all 17 municipalities). */
export const BELGRADE_BBOX = { minLat: 44.2, maxLat: 45.1, minLon: 19.95, maxLon: 20.9 } as const;

export function insideBelgradeBox(lat: number, lon: number): boolean {
  return (
    lat >= BELGRADE_BBOX.minLat &&
    lat <= BELGRADE_BBOX.maxLat &&
    lon >= BELGRADE_BBOX.minLon &&
    lon <= BELGRADE_BBOX.maxLon
  );
}

/** The 17 city municipalities, Latin and Cyrillic as used in OpenStreetMap. */
export const MUNICIPALITIES: { latin: string; cyrillic: string }[] = [
  { latin: 'Barajevo', cyrillic: 'Барајево' },
  { latin: 'Voždovac', cyrillic: 'Вождовац' },
  { latin: 'Vračar', cyrillic: 'Врачар' },
  { latin: 'Grocka', cyrillic: 'Гроцка' },
  { latin: 'Zvezdara', cyrillic: 'Звездара' },
  { latin: 'Zemun', cyrillic: 'Земун' },
  { latin: 'Lazarevac', cyrillic: 'Лазаревац' },
  { latin: 'Mladenovac', cyrillic: 'Младеновац' },
  { latin: 'Novi Beograd', cyrillic: 'Нови Београд' },
  { latin: 'Obrenovac', cyrillic: 'Обреновац' },
  { latin: 'Palilula', cyrillic: 'Палилула' },
  { latin: 'Rakovica', cyrillic: 'Раковица' },
  { latin: 'Savski venac', cyrillic: 'Савски венац' },
  { latin: 'Sopot', cyrillic: 'Сопот' },
  { latin: 'Stari grad', cyrillic: 'Стари град' },
  { latin: 'Surčin', cyrillic: 'Сурчин' },
  { latin: 'Čukarica', cyrillic: 'Чукарица' },
];
