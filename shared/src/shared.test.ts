import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  buildReportEmail,
  buildReminderEmail,
  buildFoiRequest,
  canonicalPayload,
  distanceMeters,
  isReportId,
  makeReportId,
  missingOperatorFields,
  photosWordSr,
  VIOLATIONS,
  SERIOUS_PREFIX,
} from './index';

const takenAt = new Date(2026, 11, 22, 14, 3, 5);
const hashes = ['a'.repeat(64), 'b'.repeat(64)];

test('report IDs have the right shape and are random', () => {
  const ids = new Set(Array.from({ length: 2000 }, () => makeReportId((n) => randomBytes(n))));
  assert.equal(ids.size, 2000);
  for (const id of ids) assert.ok(isReportId(id), id);
  assert.ok(!isReportId('BG-0O1IL0'));
});

test('report email contains every field the city needs', () => {
  const m = buildReportEmail({
    id: 'BG-7K3Q2M',
    violation: 'trotoar',
    address: 'Bulevar kralja Aleksandra 73',
    municipality: 'Zvezdara',
    lat: 44.805123,
    lon: 20.479111,
    accuracyMeters: 7.6,
    takenAt,
    plate: 'bg-123-ab',
    photoHashes: hashes,
    signer: { name: 'Petar Petrović', phone: '064 123 4567' },
  });
  assert.deepEqual(m.to, ['servisnicentar@beograd.gov.rs']);
  assert.deepEqual(m.cc, ['inspekcija@beograd.gov.rs']);
  assert.equal(
    m.subject,
    'Prijava nepropisnog parkiranja – Bulevar kralja Aleksandra 73, Zvezdara – 22.12.2026. 14:03 – BG-7K3Q2M',
  );
  assert.match(m.body, /Prekršaj: Parkiranje na trotoaru/);
  assert.match(m.body, /Adresa: Bulevar kralja Aleksandra 73, opština Zvezdara/);
  assert.match(m.body, /Koordinate: 44\.80512, 20\.47911 \(preciznost 8 m\)/);
  assert.match(m.body, /Vreme: 22\.12\.2026\. u 14:03/);
  assert.match(m.body, /Registarska oznaka: BG-123-AB/);
  assert.match(m.body, /U prilogu su 2 fotografije/);
  assert.match(m.body, /prijavi\.to\/provera\/BG-7K3Q2M/);
  assert.match(m.body, /1\. a{64}/);
  assert.match(m.body, /Petar Petrović\n064 123 4567/);
  assert.doesNotMatch(m.body, /Napomena/);
});

test('serious violations get the subject prefix', () => {
  const serious = VIOLATIONS.filter((v) => v.serious);
  assert.equal(serious.length, 4);
  const m = buildReportEmail({
    id: 'BG-7K3Q2M', violation: 'pesacki_prelaz', address: 'Njegoševa 12', municipality: 'Vračar',
    lat: 44.8, lon: 20.47, accuracyMeters: 5, takenAt, photoHashes: [hashes[0]],
  });
  assert.ok(m.subject.startsWith(SERIOUS_PREFIX));
  assert.match(m.body, /U prilogu je 1 fotografija na kojoj/);
});

test('reminder email names the report', () => {
  const m = buildReminderEmail({ id: 'BG-7K3Q2M', sentAt: takenAt, address: 'Njegoševa 12', municipality: 'Vračar' });
  assert.equal(m.subject, 'Podsetnik – prijava BG-7K3Q2M od 22.12.2026. bez odgovora');
  assert.match(m.body, /broj BG-7K3Q2M \(Njegoševa 12, opština Vračar\)/);
});

test('Serbian plural for photos', () => {
  assert.equal(photosWordSr(1), '1 fotografija');
  assert.equal(photosWordSr(3), '3 fotografije');
  assert.equal(photosWordSr(4), '4 fotografije');
  assert.equal(photosWordSr(12), '12 fotografija');
});

test('canonical payload is stable', () => {
  const s = canonicalPayload({
    id: 'BG-7K3Q2M', deviceKey: 'k', deviceTime: '2026-12-22T13:03:05.000Z',
    lat: 44.8051234, lon: 20.4791111, violation: 'trotoar', photoHashes: hashes,
  });
  assert.equal(s, `BG-7K3Q2M|k|2026-12-22T13:03:05.000Z|44.805123|20.479111|trotoar|${hashes.join(',')}`);
});

test('distance helper', () => {
  const d = distanceMeters({ lat: 44.8, lon: 20.47 }, { lat: 44.8009, lon: 20.47 });
  assert.ok(d > 99 && d < 101, String(d));
});

test('operator placeholders are detected', () => {
  assert.ok(missingOperatorFields().length === 6, 'placeholders expected until the operator exists');
  assert.deepEqual(missingOperatorFields({ name: 'Udruženje X', email: '{{OPERATOR_EMAIL}}' }), ['email']);
  const letter = buildFoiRequest({ periodFrom: takenAt, periodTo: takenAt, reportCount: 3, attachmentName: 'x.csv', date: takenAt });
  assert.match(letter.body, /3 prijava/);
});
