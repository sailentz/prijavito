// POST /functions/v1/attest  { deviceKey, keyId, attestation, challenge }
// iOS only: registers the install's App Attest key once.
import { fail, isHex64, json, readJson, serve } from '../_shared/http.ts';
import { registerIosKey } from '../_shared/integrity.ts';

serve(async (req) => {
  if (req.method !== 'POST') return fail(405, 'method');
  const b = await readJson<{ deviceKey: unknown; keyId: unknown; attestation: unknown; challenge: unknown }>(req);
  if (
    !b || !isHex64(b.deviceKey) || typeof b.keyId !== 'string' ||
    typeof b.attestation !== 'string' || typeof b.challenge !== 'string'
  ) return fail(400, 'bad_request');
  const result = await registerIosKey({
    deviceKey: b.deviceKey, keyId: b.keyId, attestation: b.attestation, challenge: b.challenge,
  });
  return result.ok ? json({ ok: true }) : fail(400, 'attestation_failed', result.detail);
});
