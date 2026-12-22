// POST /functions/v1/challenge → { challenge }
// One-time value for iOS App Attest key attestation (valid 5 minutes).
import { fail, json, serve } from '../_shared/http.ts';
import { db, randomHex } from '../_shared/db.ts';

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const challenge = randomHex(32);
  const { error } = await db().from('challenges').insert({ challenge });
  if (error) throw error;
  return json({ challenge });
});
