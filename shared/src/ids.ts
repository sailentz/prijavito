/**
 * Report IDs look like BG-7K3Q2M: a city prefix and 6 characters from an
 * alphabet without look-alikes (no 0/O, 1/I/L), so they can be read aloud or
 * typed from an email without mistakes.
 */
export const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const ID_PREFIX = 'BG-';
export const ID_LENGTH = 6;

const ID_PATTERN = new RegExp(`^${ID_PREFIX}[${ID_ALPHABET}]{${ID_LENGTH}}$`);

/**
 * @param randomBytes a source of cryptographically secure random bytes
 *   (expo-crypto getRandomBytes in the app, crypto.getRandomValues elsewhere).
 */
export function makeReportId(randomBytes: (n: number) => Uint8Array): string {
  const out: string[] = [];
  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % ID_ALPHABET.length);
  while (out.length < ID_LENGTH) {
    for (const b of randomBytes(ID_LENGTH * 2)) {
      if (b < limit && out.length < ID_LENGTH) out.push(ID_ALPHABET[b % ID_ALPHABET.length]);
    }
  }
  return ID_PREFIX + out.join('');
}

export function isReportId(value: string): boolean {
  return ID_PATTERN.test(value);
}

/** Normalises user input like " bg-7k3q2m " to "BG-7K3Q2M". */
export function normaliseReportId(value: string): string {
  return value.trim().toUpperCase();
}
