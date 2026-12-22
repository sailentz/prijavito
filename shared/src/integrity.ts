/**
 * The exact string that the device signs (iOS App Attest) or hashes into the
 * Play Integrity request (Android) when registering a report.
 *
 * MUST stay identical to `canonicalPayload` in supabase/functions/_shared/integrity.ts.
 */
export interface RegistrationPayload {
  id: string;
  deviceKey: string;
  deviceTime: string;
  lat: number;
  lon: number;
  violation: string;
  photoHashes: string[];
}

export function canonicalPayload(p: RegistrationPayload): string {
  return [
    p.id,
    p.deviceKey,
    p.deviceTime,
    p.lat.toFixed(6),
    p.lon.toFixed(6),
    p.violation,
    p.photoHashes.join(','),
  ].join('|');
}
