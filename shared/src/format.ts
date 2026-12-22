/**
 * Formatting helpers. All dates are shown in Belgrade time. The app runs on
 * phones set to Belgrade time; the operator scripts set TZ=Europe/Belgrade.
 */

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** 22.12.2026. */
export function formatDateSr(d: Date): string {
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}.`;
}

/** 14:03 */
export function formatTimeSr(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 22.12.2026. u 14:03 */
export function formatDateTimeSr(d: Date): string {
  return `${formatDateSr(d)} u ${formatTimeSr(d)}`;
}

/** 22.12.2026. 14:03 (for subjects, without "u") */
export function formatDateTimeShortSr(d: Date): string {
  return `${formatDateSr(d)} ${formatTimeSr(d)}`;
}

/** 44.80512, 20.47911 */
export function formatCoords(lat: number, lon: number): string {
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

export function mapLink(lat: number, lon: number): string {
  return `https://maps.google.com/?q=${lat.toFixed(5)},${lon.toFixed(5)}`;
}

/** Distance between two points in metres (haversine). */
export function distanceMeters(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Shortens a SHA-256 hex string for display: 3f9a…c21e */
export function shortHash(hex: string): string {
  return hex.length > 12 ? `${hex.slice(0, 4)}…${hex.slice(-4)}` : hex;
}

/** "1 fotografija", "2 fotografije", "5 fotografija" */
export function photosWordSr(n: number): string {
  const lastTwo = n % 100;
  const last = n % 10;
  if (last === 1 && lastTwo !== 11) return `${n} fotografija`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${n} fotografije`;
  return `${n} fotografija`;
}
