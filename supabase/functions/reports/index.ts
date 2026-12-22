// POST /functions/v1/reports — registers a report before the email opens.
// Body: { id, deviceKey, deviceTime, lat, lon, accuracy, heading, mocked,
//         violation, photoHashes, platform, integrity }
// → { id, registeredAt, editToken, street, housenumber, municipality }
import { fail, isFiniteNumber, isHex64, json, readJson, REPORT_ID, serve } from '../_shared/http.ts';
import { db, randomHex, sha256Hex } from '../_shared/db.ts';
import { canonicalPayload, integrityMode, verifyAndroid, verifyIos, type Verdict } from '../_shared/integrity.ts';

const VIOLATIONS: Record<string, boolean> = {
  trotoar: false, pesacki_prelaz: true, raskrsnica: true, javni_prevoz: true, hitne_sluzbe: true,
  biciklisticka: false, invalidi: false, blokira_ulaz: false, zelena_povrsina: false, ostalo: false,
};
const MAX_ACCURACY_M = 30;
const RATE_LIMIT_PER_HOUR = 20;
const MAX_CLOCK_SKEW_MS = 30 * 60_000;

interface Body {
  id: unknown; deviceKey: unknown; deviceTime: unknown; lat: unknown; lon: unknown;
  accuracy: unknown; heading: unknown; mocked: unknown; violation: unknown;
  photoHashes: unknown; platform: unknown;
  integrity?: { androidToken?: unknown; iosKeyId?: unknown; iosAssertion?: unknown };
}

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const b = await readJson<Body>(req);
  if (!b) return fail(400, 'bad_request');

  // --- shape ---------------------------------------------------------------
  if (typeof b.id !== 'string' || !REPORT_ID.test(b.id)) return fail(400, 'bad_id');
  if (!isHex64(b.deviceKey)) return fail(400, 'bad_device');
  if (typeof b.deviceTime !== 'string' || Number.isNaN(Date.parse(b.deviceTime))) return fail(400, 'bad_time');
  if (!isFiniteNumber(b.lat) || !isFiniteNumber(b.lon) || !isFiniteNumber(b.accuracy)) return fail(400, 'bad_location');
  if (typeof b.violation !== 'string' || !(b.violation in VIOLATIONS)) return fail(400, 'bad_violation');
  if (!Array.isArray(b.photoHashes) || b.photoHashes.length < 1 || b.photoHashes.length > 4 || !b.photoHashes.every(isHex64)) {
    return fail(400, 'bad_photos');
  }
  if (b.platform !== 'ios' && b.platform !== 'android') return fail(400, 'bad_platform');
  const photoHashes = b.photoHashes as string[];
  const deviceKey = b.deviceKey as string;

  // --- plausibility --------------------------------------------------------
  if (b.mocked === true) return fail(422, 'mock_location');
  if (b.accuracy > MAX_ACCURACY_M) return fail(422, 'low_accuracy');
  if (Math.abs(Date.now() - Date.parse(b.deviceTime)) > MAX_CLOCK_SKEW_MS) return fail(422, 'clock');
  const { data: inside } = await db().rpc('inside_belgrade', { p_lat: b.lat, p_lon: b.lon });
  if (inside !== true) return fail(422, 'outside_belgrade');

  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await db()
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('device_key', deviceKey)
    .gte('registered_at', since);
  if ((count ?? 0) >= RATE_LIMIT_PER_HOUR) return fail(429, 'rate_limit');

  // --- integrity -----------------------------------------------------------
  const payload = canonicalPayload({
    id: b.id, deviceKey, deviceTime: b.deviceTime, lat: b.lat, lon: b.lon, violation: b.violation, photoHashes,
  });
  let verdict: Verdict = { result: 'unverified', detail: 'no token' };
  const integ = b.integrity ?? {};
  if (b.platform === 'android' && typeof integ.androidToken === 'string') {
    verdict = await verifyAndroid(integ.androidToken, payload);
  } else if (b.platform === 'ios' && typeof integ.iosKeyId === 'string' && typeof integ.iosAssertion === 'string') {
    verdict = await verifyIos(deviceKey, integ.iosKeyId, integ.iosAssertion, payload);
  }
  if (integrityMode() === 'enforce' && verdict.result !== 'pass') return fail(403, 'integrity', verdict.detail);

  // --- place ---------------------------------------------------------------
  const { data: geo } = await db().rpc('geocode_point', { p_lat: b.lat, p_lon: b.lon });
  const place = (geo as { street: string | null; housenumber: string | null; municipality: string | null;
    street_osm_id: number | null; street_name: string | null }[] | null)?.[0];

  // --- store ---------------------------------------------------------------
  const editToken = randomHex(32);
  const { data: row, error } = await db()
    .from('reports')
    .insert({
      id: b.id,
      device_time: b.deviceTime,
      lat: b.lat,
      lon: b.lon,
      accuracy_m: b.accuracy,
      heading: isFiniteNumber(b.heading) ? b.heading : null,
      street_osm_id: place?.street_osm_id ?? null,
      street_name: place?.street_name ?? null,
      housenumber: place?.housenumber ?? null,
      municipality: place?.municipality ?? null,
      violation_type: b.violation,
      serious: VIOLATIONS[b.violation],
      photo_count: photoHashes.length,
      photo_hashes: photoHashes,
      platform: b.platform,
      device_key: deviceKey,
      edit_token_hash: await sha256Hex(editToken),
      integrity: verdict.result,
      integrity_detail: verdict.detail,
    })
    .select('id, registered_at')
    .single();
  if (error) {
    if (error.code === '23505') return fail(409, 'duplicate_id');
    throw error;
  }

  return json({
    id: row.id,
    registeredAt: row.registered_at,
    editToken,
    street: place?.street ?? null,
    housenumber: place?.housenumber ?? null,
    municipality: place?.municipality ?? null,
  });
});
