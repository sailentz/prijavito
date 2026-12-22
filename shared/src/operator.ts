/**
 * OPERATOR DETAILS — the ONLY place in the whole project where they live.
 *
 * Every value below is a placeholder in double braces until the legal entity
 * (udruženje) that operates the service exists. Replace each placeholder with
 * the real value, keeping the quotes. Nothing else in the codebase needs to change:
 * the app, the website, the privacy policy and the letter templates all read
 * from this file.
 *
 * Safety check: `npm run check:operator` (run from the project root) fails if
 * any {{...}} placeholder is left here. Production builds of the app and the
 * website run the same check and refuse to build.
 */
export const OPERATOR = {
  /** Full registered name of the udruženje, e.g. "Udruženje građana ..." */
  name: '{{OPERATOR_NAME}}',
  /** Registered address (street, number, postal code, city) */
  address: '{{OPERATOR_ADDRESS}}',
  /** Matični broj */
  mb: '{{OPERATOR_MB}}',
  /** PIB */
  pib: '{{OPERATOR_PIB}}',
  /** Email for information requests and privacy questions */
  email: '{{OPERATOR_EMAIL}}',
  /** Person authorised to represent the entity; signs the information requests */
  representative: '{{OPERATOR_REPRESENTATIVE}}',
} as const;

export type OperatorField = keyof typeof OPERATOR;

const PLACEHOLDER = /\{\{[A-Z_]+\}\}/;

/** Returns the names of fields that still hold a placeholder. */
export function missingOperatorFields(op: Record<string, string> = OPERATOR): string[] {
  return Object.entries(op)
    .filter(([, value]) => PLACEHOLDER.test(value) || value.trim() === '')
    .map(([key]) => key);
}

export function isOperatorComplete(): boolean {
  return missingOperatorFields().length === 0;
}
