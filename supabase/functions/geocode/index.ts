// POST /functions/v1/geocode  { lat, lon }
// → { inside, street, housenumber, municipality }
// Looks up the address for the details screen. Stores nothing.
import { fail, isFiniteNumber, json, readJson, serve } from '../_shared/http.ts';
import { db } from '../_shared/db.ts';

const inBox = (lat: number, lon: number) => lat >= 44.2 && lat <= 45.1 && lon >= 19.95 && lon <= 20.9;

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const body = await readJson<{ lat: unknown; lon: unknown }>(req);
  if (!body || !isFiniteNumber(body.lat) || !isFiniteNumber(body.lon)) return fail(400, 'bad_request');
  const { lat, lon } = body;
  if (!inBox(lat, lon)) return json({ inside: false });

  const [{ data: inside }, { data: rows, error }] = await Promise.all([
    db().rpc('inside_belgrade', { p_lat: lat, p_lon: lon }),
    db().rpc('geocode_point', { p_lat: lat, p_lon: lon }),
  ]);
  if (error) throw error;
  const row = (rows as { street: string | null; housenumber: string | null; municipality: string | null }[])?.[0];
  return json({
    inside: inside === true,
    street: row?.street ?? null,
    housenumber: row?.housenumber ?? null,
    municipality: row?.municipality ?? null,
  });
});
