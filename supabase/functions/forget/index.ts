// POST /functions/v1/forget  { deviceKey, reports: [{ id, editToken }] }
// "Obriši moje podatke": deletes this phone's reports that are not public yet
// (younger than 48 hours or never sent) and detaches the device key from the
// rest, which are already anonymous in public. Removes the App Attest key.
import { fail, isHex64, json, readJson, REPORT_ID, serve } from '../_shared/http.ts';
import { db, reportWithToken } from '../_shared/db.ts';

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const b = await readJson<{ deviceKey: unknown; reports: unknown }>(req);
  if (!b || !isHex64(b.deviceKey) || !Array.isArray(b.reports) || b.reports.length > 1000) return fail(400, 'bad_request');

  const publishedBefore = Date.now() - 48 * 3600_000;
  let deleted = 0;
  let detached = 0;
  for (const item of b.reports as { id?: unknown; editToken?: unknown }[]) {
    if (typeof item?.id !== 'string' || !REPORT_ID.test(item.id)) continue;
    const r = await reportWithToken(item.id, item.editToken);
    if (!r) continue;
    const { data } = await db().from('reports').select('registered_at, send_status').eq('id', item.id).single();
    if (data && (data.send_status !== 'sent' || Date.parse(data.registered_at) > publishedBefore)) {
      await db().from('reports').delete().eq('id', item.id);
      deleted++;
    } else {
      await db().from('reports').update({ device_key: null }).eq('id', item.id);
      detached++;
    }
  }
  await db().from('reports').update({ device_key: null }).eq('device_key', b.deviceKey);
  await db().from('devices').delete().eq('device_key', b.deviceKey);
  return json({ deleted, detached });
});
