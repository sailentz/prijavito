import { OPERATOR } from './operator';
import { formatDateSr } from './format';

/**
 * Letters the operator sends (accountability loop, steps 2 and 5).
 * They read the operator's details from operator.ts only.
 */

export interface FoiRequestInput {
  periodFrom: Date;
  periodTo: Date;
  reportCount: number;
  attachmentName: string;
  date: Date;
}

export function buildFoiRequest(input: FoiRequestInput): { subject: string; body: string } {
  const period = `${formatDateSr(input.periodFrom)} – ${formatDateSr(input.periodTo)}`;
  const body = [
    'Gradska uprava Grada Beograda',
    'Sekretarijat za inspekciju, nadzor i komunikaciju',
    '27. marta 43–45, Beograd',
    '',
    'Predmet: Zahtev za pristup informacijama od javnog značaja',
    '',
    `Na osnovu člana 15. Zakona o slobodnom pristupu informacijama od javnog značaja tražimo sledeće informacije za period ${period}:`,
    '',
    '1. Broj prijava građana o nepropisnom parkiranju primljenih preko Servisnog centra 11011 i mejla servisnicentar@beograd.gov.rs, po opštinama.',
    '2. Broj izlazaka na teren po tim prijavama.',
    '3. Broj prekršajnih naloga izdatih posle izlaska po prijavi građana.',
    `4. Za svaku prijavu sa spiska u prilogu (${input.reportCount} prijava, sa brojem, vremenom i mestom, datoteka ${input.attachmentName}): da li je bilo izlaska na teren i sa kojim ishodom.`,
    '',
    `Informacije molimo u elektronskom obliku, na adresu ${OPERATOR.email}.`,
    '',
    `${OPERATOR.name}, ${OPERATOR.address}, ${formatDateSr(input.date)}`,
    `MB ${OPERATOR.mb}, PIB ${OPERATOR.pib}`,
    OPERATOR.representative,
  ].join('\n');
  return { subject: 'Zahtev za pristup informacijama od javnog značaja', body };
}

export interface HotspotLetterInput {
  street: string;
  municipality: string;
  reportCount: number;
  days: number;
  topViolations: string[];
  date: Date;
}

export function buildHotspotLetter(input: HotspotLetterInput): { subject: string; body: string } {
  const body = [
    'Gradska uprava Grada Beograda',
    'Sekretarijat za saobraćaj',
    `Opština ${input.municipality}`,
    '',
    `Predmet: Predlog trajnog rešenja za nepropisno parkiranje – ${input.street}, ${input.municipality}`,
    '',
    `Građani su u poslednjih ${input.days} dana preko aplikacije Prijavi To poslali ${input.reportCount} prijava nepropisnog parkiranja za deo ulice ${input.street} (opština ${input.municipality}).`,
    `Najčešći prekršaji: ${input.topViolations.join(', ')}.`,
    '',
    'Ponovljene prijave na istom mestu pokazuju da pojedinačne kazne ne rešavaju problem. Predlažemo:',
    '1. postavljanje stubića ili drugih fizičkih prepreka na trotoaru,',
    '2. uključivanje ove ulice u rute sistema „Oko sokolovo“.',
    '',
    `Podaci su javni na prijavi.to. Molimo vas da nas obavestite o odluci na adresu ${OPERATOR.email}.`,
    '',
    `${OPERATOR.name}, ${OPERATOR.address}, ${formatDateSr(input.date)}`,
    OPERATOR.representative,
  ].join('\n');
  return { subject: `Predlog trajnog rešenja za nepropisno parkiranje – ${input.street}`, body };
}
