// POST /functions/v1/report-followup  { id, editToken, answer }
// answer: 'replied' | 'officer_came' | 'no_reply'
import { fail, json, readJson, REPORT_ID, serve } from '../_shared/http.ts';
import { db, reportWithToken } from '../_shared/db.ts';

const ANSWERS = new Set(['replied', 'officer_came', 'no_reply']);

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const b = await readJson<{ id: unknown; editToken: unknown; answer: unknown }>(req);
  if (!b || typeof b.id !== 'string' || !REPORT_ID.test(b.id)) return fail(400, 'bad_request');
  if (typeof b.answer !== 'string' || !ANSWERS.has(b.answer)) return fail(400, 'bad_answer');
  const report = await reportWithToken(b.id, b.editToken);
  if (!report) return fail(404, 'not_found');
  if (report.send_status !== 'sent') return fail(409, 'not_sent');

  const { error } = await db()
    .from('reports')
    .update({ followup: b.answer, followup_at: new Date().toISOString() })
    .eq('id', b.id);
  if (error) throw error;
  return json({ ok: true });
});
