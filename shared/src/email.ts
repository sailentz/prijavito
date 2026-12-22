import { formatCoords, formatDateTimeShortSr, formatDateTimeSr, formatDateSr, mapLink, photosWordSr } from './format';
import { getViolation, type ViolationId } from './violations';
import { DEFAULT_SETTINGS } from './settings';

export interface ReportEmailInput {
  id: string;
  violation: ViolationId;
  /** Street and house number, e.g. "Bulevar kralja Aleksandra 73" */
  address: string;
  /** Municipality, e.g. "Zvezdara"; empty when unknown */
  municipality: string;
  lat: number;
  lon: number;
  accuracyMeters: number;
  /** Time of the first photo */
  takenAt: Date;
  plate?: string;
  note?: string;
  photoHashes: string[];
  signer?: { name?: string; phone?: string };
  to?: string[];
  cc?: string[];
  websiteUrl?: string;
}

export interface EmailMessage {
  to: string[];
  cc: string[];
  subject: string;
  body: string;
}

export const SERIOUS_PREFIX = 'UGROŽENA BEZBEDNOST – ';

function placeLine(address: string, municipality: string): string {
  return municipality ? `${address}, ${municipality}` : address;
}

function verifyUrl(website: string, id: string): string {
  const host = website.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return `${host}/provera/${id}`;
}

function signature(signer?: { name?: string; phone?: string }): string {
  const lines = ['S poštovanjem,'];
  if (signer?.name?.trim()) lines.push(signer.name.trim());
  if (signer?.phone?.trim()) lines.push(signer.phone.trim());
  return lines.join('\n');
}

export function buildReportEmail(input: ReportEmailInput): EmailMessage {
  const violation = getViolation(input.violation);
  if (!violation) throw new Error(`Unknown violation type: ${input.violation}`);
  const website = input.websiteUrl ?? DEFAULT_SETTINGS.websiteUrl;

  const subject =
    (violation.serious ? SERIOUS_PREFIX : '') +
    `Prijava nepropisnog parkiranja – ${placeLine(input.address, input.municipality)} – ${formatDateTimeShortSr(input.takenAt)} – ${input.id}`;

  const lines: string[] = [
    'Poštovani,',
    '',
    'prijavljujem nepropisno parkirano vozilo i molim da komunalna milicija izađe na teren dok je vozilo još tu.',
    '',
    `Prekršaj: ${violation.emailLabel}`,
    `Adresa: ${input.address}${input.municipality ? `, opština ${input.municipality}` : ''}`,
    `Koordinate: ${formatCoords(input.lat, input.lon)} (preciznost ${Math.round(input.accuracyMeters)} m)`,
    `Mapa: ${mapLink(input.lat, input.lon)}`,
    `Vreme: ${formatDateTimeSr(input.takenAt)}`,
  ];
  if (input.plate?.trim()) lines.push(`Registarska oznaka: ${input.plate.trim().toUpperCase()}`);
  if (input.note?.trim()) lines.push(`Napomena: ${input.note.trim()}`);
  lines.push(
    '',
    input.photoHashes.length === 1
      ? 'U prilogu je 1 fotografija na kojoj se vide registarska oznaka i mesto prekršaja.'
      : `U prilogu su ${photosWordSr(input.photoHashes.length)} na kojima se vide registarska oznaka i mesto prekršaja.`,
    '',
    'Molim vas da me obavestite koje su mere preduzete.',
    '',
    `Broj prijave: ${input.id}`,
    `Provera vremena i mesta: ${verifyUrl(website, input.id)}`,
    `Otisci fotografija (SHA-256):`,
    ...input.photoHashes.map((h, i) => `${i + 1}. ${h}`),
    '',
    signature(input.signer),
    '',
    'Poslato preko aplikacije Prijavi To (prijavi.to). Prijavu šalje građanin lično, sa svoje adrese.',
  );

  return {
    to: input.to ?? DEFAULT_SETTINGS.to,
    cc: input.cc ?? DEFAULT_SETTINGS.cc,
    subject,
    body: lines.join('\n'),
  };
}

export interface ReminderEmailInput {
  id: string;
  sentAt: Date;
  address: string;
  municipality: string;
  signer?: { name?: string; phone?: string };
  to?: string[];
  cc?: string[];
}

export function buildReminderEmail(input: ReminderEmailInput): EmailMessage {
  const subject = `Podsetnik – prijava ${input.id} od ${formatDateSr(input.sentAt)} bez odgovora`;
  const body = [
    'Poštovani,',
    '',
    `${formatDateTimeSr(input.sentAt)} poslao/la sam prijavu nepropisnog parkiranja broj ${input.id} (${input.address}${
      input.municipality ? `, opština ${input.municipality}` : ''
    }). Do danas nisam dobio/la odgovor o preduzetim merama.`,
    '',
    'Molim vas da me obavestite da li je komunalna milicija postupila po prijavi.',
    '',
    signature(input.signer),
  ].join('\n');
  return {
    to: input.to ?? DEFAULT_SETTINGS.to,
    cc: input.cc ?? DEFAULT_SETTINGS.cc,
    subject,
    body,
  };
}
