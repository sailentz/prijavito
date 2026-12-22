// Device integrity checks: Google Play Integrity (Android) and Apple App
// Attest (iOS). The verdict is stored with each report; only reports with
// verdict "pass" are published.
//
// INTEGRITY_MODE:
//   record  (launch default) — store the verdict, accept the report
//   enforce — reject reports whose verdict is not "pass"
import { SignJWT, importPKCS8 } from 'npm:jose@5';
import { verifyAssertion, verifyAttestation } from 'npm:node-app-attest@2';
import { Buffer } from 'node:buffer';
import { db, sha256Hex } from './db.ts';

export type Verdict = { result: 'pass' | 'fail' | 'unverified'; detail: string };

export const integrityMode = (): 'record' | 'enforce' =>
  Deno.env.get('INTEGRITY_MODE') === 'enforce' ? 'enforce' : 'record';

/** MUST stay identical to canonicalPayload in shared/src/integrity.ts. */
export function canonicalPayload(p: {
  id: string; deviceKey: string; deviceTime: string; lat: number; lon: number; violation: string; photoHashes: string[];
}): string {
  return [p.id, p.deviceKey, p.deviceTime, p.lat.toFixed(6), p.lon.toFixed(6), p.violation, p.photoHashes.join(',')].join('|');
}

// ---------------------------------------------------------------- Android --

let googleToken: { value: string; expires: number } | null = null;

async function googleAccessToken(): Promise<string> {
  if (googleToken && googleToken.expires > Date.now() + 60_000) return googleToken.value;
  const raw = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON');
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON missing');
  const sa = JSON.parse(raw) as { client_email: string; private_key: string };
  const key = await importPKCS8(sa.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/playintegrity' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!res.ok) throw new Error(`Google token error ${res.status}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  googleToken = { value: body.access_token, expires: Date.now() + body.expires_in * 1000 };
  return googleToken.value;
}

export async function verifyAndroid(token: string, payload: string): Promise<Verdict> {
  const pkg = Deno.env.get('ANDROID_PACKAGE');
  if (!pkg) return { result: 'unverified', detail: 'ANDROID_PACKAGE not set' };
  try {
    const res = await fetch(`https://playintegrity.googleapis.com/v1/${pkg}:decodeIntegrityToken`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await googleAccessToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ integrity_token: token }),
    });
    if (!res.ok) return { result: 'unverified', detail: `decode ${res.status}` };
    const { tokenPayloadExternal: t } = (await res.json()) as {
      tokenPayloadExternal: {
        requestDetails?: { requestPackageName?: string; requestHash?: string };
        appIntegrity?: { appRecognitionVerdict?: string };
        deviceIntegrity?: { deviceRecognitionVerdict?: string[] };
      };
    };
    const expectedHash = await sha256Hex(payload);
    if (t.requestDetails?.requestPackageName !== pkg) return { result: 'fail', detail: 'package' };
    if (t.requestDetails?.requestHash !== expectedHash) return { result: 'fail', detail: 'request hash' };
    if (t.appIntegrity?.appRecognitionVerdict !== 'PLAY_RECOGNIZED') {
      return { result: 'fail', detail: `app ${t.appIntegrity?.appRecognitionVerdict}` };
    }
    if (!t.deviceIntegrity?.deviceRecognitionVerdict?.includes('MEETS_DEVICE_INTEGRITY')) {
      return { result: 'fail', detail: 'device' };
    }
    return { result: 'pass', detail: 'play' };
  } catch (e) {
    console.error('play integrity', e);
    return { result: 'unverified', detail: 'play error' };
  }
}

// -------------------------------------------------------------------- iOS --

function appleIds() {
  const bundleIdentifier = Deno.env.get('IOS_BUNDLE_ID');
  const teamIdentifier = Deno.env.get('IOS_TEAM_ID');
  if (!bundleIdentifier || !teamIdentifier) return null;
  return { bundleIdentifier, teamIdentifier };
}

/** One-time key attestation per app install. Stores the public key. */
export async function registerIosKey(input: {
  deviceKey: string; keyId: string; attestation: string; challenge: string;
}): Promise<{ ok: boolean; detail: string }> {
  const ids = appleIds();
  if (!ids) return { ok: false, detail: 'IOS_BUNDLE_ID / IOS_TEAM_ID not set' };
  const { data: ch } = await db().from('challenges').delete().eq('challenge', input.challenge).select().maybeSingle();
  if (!ch || Date.now() - new Date(ch.created_at).getTime() > 5 * 60_000) return { ok: false, detail: 'challenge' };
  try {
    const { publicKey } = verifyAttestation({
      attestation: Buffer.from(input.attestation, 'base64'),
      challenge: input.challenge,
      keyId: input.keyId,
      ...ids,
      allowDevelopmentEnvironment: Deno.env.get('IOS_ALLOW_DEV') === 'true',
    });
    const { error } = await db().from('devices').upsert({
      device_key: input.deviceKey,
      platform: 'ios',
      ios_key_id: input.keyId,
      ios_public_key: publicKey,
      ios_sign_count: 0,
    });
    if (error) throw error;
    return { ok: true, detail: 'attested' };
  } catch (e) {
    console.error('app attest', e);
    return { ok: false, detail: 'attestation invalid' };
  }
}

export async function verifyIos(deviceKey: string, keyId: string, assertion: string, payload: string): Promise<Verdict> {
  const ids = appleIds();
  if (!ids) return { result: 'unverified', detail: 'IOS ids not set' };
  const { data: dev } = await db().from('devices').select('*').eq('device_key', deviceKey).maybeSingle();
  if (!dev || dev.ios_key_id !== keyId || !dev.ios_public_key) return { result: 'unverified', detail: 'no attested key' };
  try {
    const { signCount } = verifyAssertion({
      assertion: Buffer.from(assertion, 'base64'),
      payload,
      publicKey: dev.ios_public_key,
      ...ids,
      signCount: Number(dev.ios_sign_count),
    });
    await db().from('devices').update({ ios_sign_count: signCount }).eq('device_key', deviceKey);
    return { result: 'pass', detail: 'app attest' };
  } catch (e) {
    console.error('app attest assertion', e);
    return { result: 'fail', detail: 'assertion invalid' };
  }
}
