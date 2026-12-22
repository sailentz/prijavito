// GET /functions/v1/verify?id=BG-7K3Q2M
// Public proof that a report was registered: time, municipality, photo
// fingerprints. No address, no coordinates, no plate, no photos.
import { fail, json, REPORT_ID, serve } from '../_shared/http.ts';
import { db } from '../_shared/db.ts';

serve(async (req) => {
  if (req.method !== 'GET') return fail(405, 'method');
  const id = (new URL(req.url).searchParams.get('id') ?? '').trim().toUpperCase();
  if (!REPORT_ID.test(id)) return fail(400, 'bad_id');
  const { data, error } = await db()
    .from('reports')
    .select('id, registered_at, municipality, photo_count, photo_hashes, send_status, integrity')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.send_status === 'cancelled') return fail(404, 'not_found');
  return json({
    id: data.id,
    registeredAt: data.registered_at,
    municipality: data.municipality,
    photoCount: data.photo_count,
    photoHashes: data.photo_hashes,
    sent: data.send_status === 'sent',
    deviceVerified: data.integrity === 'pass',
  });
});
