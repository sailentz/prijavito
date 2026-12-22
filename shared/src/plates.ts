/**
 * Finds Serbian registration plates in text recognised from photos (OCR).
 *
 * Serbian plates read "BG 1234-AB": a two-letter registration area code,
 * 3–5 digits, a dash and two letters (Latin script). OCR output is messy: the
 * coat of arms between the code and the digits becomes stray symbols, the
 * dash may be missing, and look-alike characters get swapped (O/0, I/1, S/5,
 * B/8). This module cleans that up and returns candidates, best first.
 *
 * The result is only a suggestion: the user always confirms or corrects it.
 */

/** Registration area codes; a match with a known code ranks higher. */
const KNOWN_CODES = new Set([
  'AL', 'AR', 'AC', 'BB', 'BČ', 'BG', 'BO', 'BP', 'BT', 'BU', 'ČA', 'DE', 'GM', 'IC', 'IN', 'JA', 'KA', 'KC',
  'KG', 'KI', 'KL', 'KM', 'KO', 'KŠ', 'KV', 'KŽ', 'LB', 'LE', 'LO', 'LU', 'NG', 'NI', 'NP', 'NS', 'NV', 'PA',
  'PB', 'PE', 'PI', 'PK', 'PN', 'PO', 'PP', 'PR', 'PT', 'PŽ', 'RA', 'RU', 'SA', 'SD', 'SJ', 'SM', 'SO', 'SP',
  'ST', 'SU', 'ŠA', 'ŠC', 'TO', 'TS', 'TT', 'UB', 'UE', 'VA', 'VB', 'VL', 'VP', 'VR', 'VS', 'ZA', 'ZR',
]);

const LETTER = 'A-ZČĆŠŽĐ';
const TO_DIGIT: Record<string, string> = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6' };
const TO_LETTER: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '8': 'B', '6': 'G' };

const PATTERN = new RegExp(
  `(?:^|[^${LETTER}0-9])([${LETTER}0-9]{2})\\s*([0-9OQDILZSBG]{3,5})\\s*-?\\s*([${LETTER}0-9]{2})(?=$|[^${LETTER}0-9])`,
  'g',
);

function clean(text: string): string {
  return text
    .toUpperCase()
    .replace(/[–—−_]/g, '-')
    .replace(new RegExp(`[^${LETTER}0-9\\-]+`, 'g'), ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function asLetters(s: string): string | null {
  const out = [...s].map((c) => TO_LETTER[c] ?? c).join('');
  return new RegExp(`^[${LETTER}]+$`).test(out) ? out : null;
}

function asDigits(s: string): string | null {
  const realDigits = [...s].filter((c) => c >= '0' && c <= '9').length;
  if (realDigits < 2) return null; // too little evidence: probably a word, not a number
  const out = [...s].map((c) => TO_DIGIT[c] ?? c).join('');
  return /^[0-9]+$/.test(out) ? out : null;
}

/** Plates found in one block of text, formatted "BG 1234-AB". */
export function platesInText(text: string): string[] {
  const found: string[] = [];
  const t = clean(text);
  for (const m of t.matchAll(PATTERN)) {
    const code = asLetters(m[1]);
    const digits = asDigits(m[2]);
    const letters = asLetters(m[3]);
    if (code && digits && letters) found.push(`${code} ${digits}-${letters}`);
  }
  return found;
}

/**
 * Candidates from all photos of a report, best first: known area codes before
 * unknown ones, then plates seen in more photos. Each photo's lines are tried
 * one by one and joined, because OCR often splits "BG" and "1234-AB".
 */
export function findPlates(photosLines: string[][]): string[] {
  const score = new Map<string, number>();
  for (const lines of photosLines) {
    const inPhoto = new Set<string>();
    for (const chunk of [...lines, lines.join(' ')]) for (const p of platesInText(chunk)) inPhoto.add(p);
    for (const p of inPhoto) score.set(p, (score.get(p) ?? 0) + 1);
  }
  return [...score.entries()]
    .sort((a, b) => {
      const known = Number(KNOWN_CODES.has(b[0].slice(0, 2))) - Number(KNOWN_CODES.has(a[0].slice(0, 2)));
      return known !== 0 ? known : b[1] - a[1];
    })
    .map(([p]) => p);
}

/** Normalises a plate typed by the user: "bg1234ab" → "BG 1234-AB"; leaves other formats alone. */
export function formatPlate(input: string): string {
  const found = platesInText(input);
  return found.length === 1 ? found[0] : input.trim().toUpperCase();
}
