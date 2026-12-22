// Monthly information request (accountability loop, step 2).
// Produces the letter and the CSV list of the month's sent reports.
//   npm run foi --workspace ops                 → previous month
//   npm run foi --workspace ops -- --month 2027-01
// Send both files to the Secretariat from the operator's email address.
// The authority has 15 days to answer; if it doesn't, file a complaint
// (žalba) with the Poverenik.
import { buildFoiRequest, formatDateTimeSr, getViolation } from '@prijavi/shared';
import { arg, csv, db, FOLLOWUP_SR, outDir, requireOperator, write } from './lib';

requireOperator();

const now = new Date();
let year: number;
let m: number;
const monthArg = arg('month');
if (monthArg) {
  [year, m] = monthArg.split('-').map(Number);
} else {
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  year = prev.getFullYear();
  m = prev.getMonth() + 1;
}
const from = new Date(year, m - 1, 1);
const to = new Date(year, m, 0, 23, 59, 59);

const { data, error } = await db()
  .from('reports')
  .select('id, registered_at, street_name, housenumber, municipality, violation_type, followup')
  .eq('send_status', 'sent')
  .neq('integrity', 'fail')
  .gte('registered_at', from.toISOString())
  .lte('registered_at', to.toISOString())
  .order('registered_at');
if (error) throw error;

const label = `${year}-${String(m).padStart(2, '0')}`;
const attachmentName = `prijave-${label}.csv`;
const dir = outDir(`foi-${label}`);

write(
  dir,
  attachmentName,
  csv([
    ['Broj prijave', 'Vreme', 'Adresa', 'Opština', 'Prekršaj', 'Ishod prema građaninu'],
    ...data.map((r) => [
      r.id,
      formatDateTimeSr(new Date(r.registered_at)),
      [r.street_name, r.housenumber].filter(Boolean).join(' '),
      r.municipality,
      getViolation(r.violation_type)?.emailLabel ?? r.violation_type,
      FOLLOWUP_SR[r.followup] ?? r.followup,
    ]),
  ]),
);

const letter = buildFoiRequest({ periodFrom: from, periodTo: to, reportCount: data.length, attachmentName, date: now });
write(dir, 'zahtev.txt', `${letter.subject}\n\n${letter.body}\n`);

console.log(`${data.length} reports for ${label}.`);
console.log(`Letter and list written to ${dir}`);
console.log('Send to: inspekcija@beograd.gov.rs (CC servisnicentar@beograd.gov.rs). Answer due within 15 days.');
