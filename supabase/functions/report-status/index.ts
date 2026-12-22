// POST /functions/v1/report-status  { id, editToken, status: 'sent' | 'cancelled' }
import { fail, json, readJson, REPORT_ID, serve } from '../_shared/http.ts';
import { db, reportWithToken } from '../_shared/db.ts';

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const b = await readJson<{ id: unknown; editToken: unknown; status: unknown }>(req);
  if (!b || typeof b.id !== 'string' || !REPORT_ID.test(b.id)) return fail(400, 'bad_request');
  if (b.status !== 'sent' && b.status !== 'cancelled') return fail(400, 'bad_status');
  const report = await reportWithToken(b.id, b.editToken);
  if (!report) return fail(404, 'not_found');
  if (report.send_status === 'sent') return json({ ok: true }); // already final

  const { error } = await db()
    .from('reports')
    .update({ send_status: b.status, sent_at: b.status === 'sent' ? new Date().toISOString() : null })
    .eq('id', b.id);
  if (error) throw error;
  return json({ ok: true });
});
