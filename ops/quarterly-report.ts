// Quarterly check (accountability loop, step 4).
// Computes the no-reply share for the previous quarter; above the threshold
// (50%) it drafts a complaint to the Zaštitnik građana with the data.
//   npm run quarter --workspace ops
//   npm run quarter --workspace ops -- --quarter 2027-1
import { formatDateSr, OPERATOR, OPERATOR_THRESHOLDS } from '@prijavi/shared';
import { arg, csv, db, outDir, requireOperator, write } from './lib';

requireOperator();

const now = new Date();
let year: number;
let q: number;
if (arg('quarter')) {
  [year, q] = arg('quarter')!.split('-').map(Number);
} else {
  const current = Math.floor(now.getMonth() / 3) + 1;
  q = current === 1 ? 4 : current - 1;
  year = current === 1 ? now.getFullYear() - 1 : now.getFullYear();
}
const from = new Date(year, (q - 1) * 3, 1);
const to = new Date(year, q * 3, 0, 23, 59, 59);

const { data, error } = await db()
  .from('reports')
  .select('municipality, followup')
  .eq('send_status', 'sent')
  .eq('integrity', 'pass')
  .gte('registered_at', from.toISOString())
  .lte('registered_at', to.toISOString());
if (error) throw error;

type Row = { reports: number; known: number; answered: number; noReply: number };
const by = new Map<string, Row>();
const total: Row = { reports: 0, known: 0, answered: 0, noReply: 0 };
for (const r of data) {
  const key = r.municipality ?? 'Nepoznato';
  const row = by.get(key) ?? { reports: 0, known: 0, answered: 0, noReply: 0 };
  for (const t of [row, total]) {
    t.reports++;
    if (r.followup !== 'unanswered') t.known++;
    if (r.followup === 'replied' || r.followup === 'officer_came') t.answered++;
    if (r.followup === 'no_reply') t.noReply++;
  }
  by.set(key, row);
}

const share = (a: number, b: number) => (b ? a / b : 0);
const pct = (a: number, b: number) => `${Math.round(100 * share(a, b))}%`;
const label = `${year}-Q${q}`;
const dir = outDir(`kvartal-${label}`);

write(dir, 'po-opstinama.csv', csv([
  ['Opština', 'Prijava', 'Sa poznatim ishodom', 'Odgovoreno', 'Bez odgovora', 'Udeo bez odgovora'],
  ...[...by.entries()].sort((a, b) => b[1].reports - a[1].reports)
    .map(([m, r]) => [m, r.reports, r.known, r.answered, r.noReply, pct(r.noReply, r.known)]),
  ['Ukupno', total.reports, total.known, total.answered, total.noReply, pct(total.noReply, total.known)],
]));

const noReplyShare = share(total.noReply, total.known);
console.log(`${label}: ${total.reports} reports, no reply ${pct(total.noReply, total.known)} of ${total.known} with a known outcome.`);

if (noReplyShare > OPERATOR_THRESHOLDS.ombudsmanNoReplyShare) {
  const body = [
    'Zaštitnik građana',
    'Deligradska 16, Beograd',
    '',
    'Predmet: Pritužba na rad Gradske uprave Grada Beograda – postupanje po prijavama nepropisnog parkiranja',
    '',
    `U periodu ${formatDateSr(from)} – ${formatDateSr(to)} građani su preko aplikacije Prijavi To poslali ${total.reports} prijava nepropisnog parkiranja Servisnom centru Grada Beograda i Sekretarijatu za inspekciju, nadzor i komunikaciju.`,
    `Za ${total.known} prijava građani su nam javili ishod 72 sata posle slanja. U ${total.noReply} slučajeva (${pct(total.noReply, total.known)}) nisu dobili nikakav odgovor, iako je najavljeno da se građanima odgovara u roku od 72 sata.`,
    '',
    'Pre ove pritužbe uputili smo Sekretarijatu mesečne zahteve za pristup informacijama sa spiskom prijava.',
    'Molimo vas da ispitate postupanje Gradske uprave po prijavama građana. Podaci po opštinama su u prilogu.',
    '',
    `${OPERATOR.name}, ${OPERATOR.address}, ${formatDateSr(now)}`,
    OPERATOR.representative,
  ].join('\n');
  write(dir, 'prituzba-zastitniku.txt', body + '\n');
  console.log(`Above the ${Math.round(100 * OPERATOR_THRESHOLDS.ombudsmanNoReplyShare)}% threshold: complaint drafted in ${dir}`);
} else {
  console.log(`Below the threshold; no complaint drafted. Data in ${dir}`);
}
