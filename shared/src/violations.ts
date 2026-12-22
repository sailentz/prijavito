/**
 * Violation types. Labels are what the user sees in the app; `emailLabel` is the
 * wording used in the report email. `serious` types show the "call 192" screen
 * and get the "UGROŽENA BEZBEDNOST" subject prefix.
 *
 * Keep `id` values stable: they are stored in the database and published.
 */
export const VIOLATIONS = [
  { id: 'trotoar', label: 'Na trotoaru', emailLabel: 'Parkiranje na trotoaru', serious: false },
  { id: 'pesacki_prelaz', label: 'Na pešačkom prelazu ili bliže od 5 m', emailLabel: 'Parkiranje na pešačkom prelazu ili na manje od 5 m od njega', serious: true },
  { id: 'raskrsnica', label: 'Na raskrsnici ili bliže od 5 m', emailLabel: 'Parkiranje na raskrsnici ili na manje od 5 m od nje', serious: true },
  { id: 'javni_prevoz', label: 'Na stajalištu javnog prevoza ili tramvajskim šinama', emailLabel: 'Parkiranje na stajalištu javnog prevoza ili na tramvajskim šinama', serious: true },
  { id: 'hitne_sluzbe', label: 'Blokira prilaz hitnim službama ili hidrant', emailLabel: 'Vozilo blokira prilaz hitnim službama ili hidrant', serious: true },
  { id: 'biciklisticka', label: 'Na biciklističkoj stazi ili traci', emailLabel: 'Parkiranje na biciklističkoj stazi ili traci', serious: false },
  { id: 'invalidi', label: 'Na mestu za osobe sa invaliditetom', emailLabel: 'Parkiranje na mestu za osobe sa invaliditetom bez prava na to', serious: false },
  { id: 'blokira_ulaz', label: 'Blokira ulaz, garažu ili rampu za kolica', emailLabel: 'Vozilo blokira ulaz, garažu ili rampu za invalidska kolica', serious: false },
  { id: 'zelena_povrsina', label: 'Na zelenoj površini', emailLabel: 'Parkiranje na zelenoj površini', serious: false },
  { id: 'ostalo', label: 'Ostalo (opiši u napomeni)', emailLabel: 'Nepropisno parkiranje (opis u napomeni)', serious: false },
] as const;

export type ViolationId = (typeof VIOLATIONS)[number]['id'];
export type Violation = (typeof VIOLATIONS)[number];

export const VIOLATION_IDS = VIOLATIONS.map((v) => v.id) as ViolationId[];

export function getViolation(id: string): Violation | undefined {
  return VIOLATIONS.find((v) => v.id === id);
}

export function isViolationId(id: string): id is ViolationId {
  return VIOLATIONS.some((v) => v.id === id);
}
