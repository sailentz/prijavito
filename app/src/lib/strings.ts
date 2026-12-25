/**
 * All text the user sees, in plain Serbian (Latin script), informal "ti".
 * Change wording here; screens never hard-code text.
 */
import { liceWord } from '@prijavi/shared';

export const S = {
  appName: 'Prijavi To',

  onboarding: {
    cards: [
      { title: 'Prijava za manje od minuta', body: 'Slikaj vozilo, izaberi prekršaj i pošalji. Adresu, vreme i koordinate popunjavamo umesto tebe.' },
      { title: 'Mejl šalješ ti', body: 'Prijava ide sa tvog mejl naloga direktno gradskim službama. Mi je ne šaljemo i ne čuvamo slike.' },
      { title: 'Javna statistika, bez tablica', body: 'Čuvamo samo anonimnu statistiku: gde, kada i da li je neko odgovorio. Objavljujemo je posle 48 sati, bez tablica i slika.' },
    ],
    next: 'Dalje',
    signerTitle: 'Potpis u mejlu (nije obavezno)',
    signerBody: 'Prijava sa imenom ima veću težinu. Ime i telefon ostaju samo na tvom telefonu.',
    name: 'Ime i prezime',
    phone: 'Telefon',
    consent: 'Slažem se da se anonimna statistika mojih prijava čuva i objavljuje kako je opisano u Politici privatnosti.',
    privacyLink: 'Politika privatnosti',
    start: 'Počni',
    permissionsTitle: 'Dozvole',
    permissionsBody: 'Treba nam kamera za slike, lokacija za adresu i obaveštenja da te pitamo da li je neko odgovorio na prijavu.',
    allow: 'Dozvoli',
  },

  home: {
    report: 'Prijavi vozilo',
    myReports: 'Moje prijave',
    none: 'Još nemaš prijava.',
    map: 'Mapa grada',
    settings: 'Podešavanja',
    statusSent: 'Poslato',
    statusRegistered: 'Nije poslato',
    statusCancelled: 'Odustao/la si',
    followupPending: 'Čeka se odgovor',
    followup: { replied: 'Odgovorili su', officer_came: 'Milicija je izašla', no_reply: 'Bez odgovora', unanswered: '' },
  },

  camera: {
    hint: 'Slikaj tako da se vide tablica i mesto: trotoar, pešački prelaz ili znak. Lica zamagljujemo sami, ali je najbolje da ljudi ne budu u kadru.',
    counter: (n: number, max: number) => `Slika ${n} od ${max}`,
    next: 'Dalje',
    retake: 'Obriši',
    noPermission: 'Bez dozvole za kameru ne možemo da napravimo prijavu.',
    openSettings: 'Otvori podešavanja',
    locating: 'Tražimo tvoju lokaciju…',
    tooFar: 'Ova slika je predaleko od prve. Sve slike moraju biti sa istog mesta.',
    tooLate: 'Prošlo je više od 10 minuta od prve slike. Počni novu prijavu.',
    take: 'Slikaj',
  },

  photos: {
    title: 'Lica na slikama',
    intro: 'Lica zamagljujemo automatski, pre slanja. Ako je neko lice ostalo vidljivo, dodirni ga na slici. Dodir na tvoje zamagljenje ga uklanja.',
    searching: 'Tražimo lica…',
    found: (n: number) => `Zamagljeno automatski: ${n} ${liceWord(n)}.`,
    none: 'Nismo našli lica. Ako ih ima, dodirni ih na slici.',
    failed: 'Na ovoj slici nismo uspeli da potražimo lica. Ako ih ima, dodirni ih na slici.',
    manual: (n: number) => `Ti si zamaglio/la: ${n}.`,
    photoN: (n: number) => `Slika ${n}`,
    tapHint: 'Dodirni lice da ga zamagliš',
    next: 'Dalje',
  },

  details: {
    title: 'Šta je prekršaj?',
    address: 'Adresa',
    editAddress: 'Ispravi adresu',
    addressPlaceholder: 'Ulica i broj',
    municipality: 'Opština',
    time: 'Vreme',
    plate: 'Registarska oznaka (nije obavezno)',
    platePlaceholder: 'npr. BG 1234-AB',
    plateDetected: 'Prepoznato sa slike — proveri.',
    platePick: 'Na slikama su prepoznate tablice. Izaberi pravu:',
    plateReading: 'Čitamo tablicu sa slike…',
    note: 'Napomena (nije obavezno)',
    next: 'Dalje',
    pickType: 'Izaberi vrstu prekršaja.',
    needAddress: 'Upiši adresu.',
    lookingUp: 'Tražimo adresu…',
  },

  danger: {
    title: 'Ovo je opasno za pešake',
    body: 'Pozovi policiju na 192 dok je vozilo tu. Mejl prijava ide u svakom slučaju.',
    call: (phone: string) => `Pozovi ${phone}`,
    continue: 'Nastavi na mejl',
  },

  review: {
    title: 'Proveri prijavu',
    to: 'Za',
    cc: 'Kopija',
    subject: 'Naslov',
    attachments: (n: number) => `Prilog: ${n} ${n === 1 ? 'fotografija' : 'fotografije'}`,
    confirm: 'Potvrđujem da je prijava tačna',
    send: 'Otvori mejl i pošalji',
    preparing: 'Pripremamo slike…',
    stale: (min: number) => `Slike su starije od ${min} minuta. Ako vozilo više nije tu, prijava neće pomoći.`,
    noMail: 'Na ovom telefonu nije podešena aplikacija Mail. Kopirali smo adrese primalaca, nalepi ih u polje Za.',
  },

  confirm: {
    title: 'Da li je mejl poslat?',
    yes: 'Da, poslato',
    no: 'Ne, odustajem',
    retry: 'Otvori mejl ponovo',
    done: 'Hvala! Prijava je poslata.',
    doneBody: (h: number) => `Za ${h} sata ćemo te pitati da li ti se neko javio.`,
    home: 'Na početnu',
  },

  followup: {
    notificationTitle: 'Da li ti se neko javio?',
    notificationBody: (id: string, h: number) => `Prošlo je ${h} sata od prijave ${id}. Da li ti se neko javio?`,
    question: 'Da li ti se neko javio?',
    replied: 'Da, odgovorili su',
    officerCame: 'Komunalna milicija je izašla',
    noReply: 'Ne, bez odgovora',
    thanks: 'Hvala, zabeleženo.',
    reminderTitle: 'Pošalji podsetnik',
    reminderBody: 'Jedan dodir: mejl sa brojem prijave, istim službama.',
    reminderButton: 'Otvori podsetnik',
    tooEarly: (h: number) => `Pitanje stiže ${h} sata posle slanja.`,
    verify: 'Javna provera prijave',
  },

  map: {
    title: 'Mapa grada',
    intro: 'Prijave starije od 48 sati, bez tablica i slika.',
    municipality: 'Opština',
    reports: 'Prijava',
    answered: 'Odgovoreno u roku od 72 h',
    open: 'Otvori mapu na prijavi.to',
    loading: 'Učitavamo…',
    empty: 'Još nema objavljenih prijava.',
  },

  settings: {
    title: 'Podešavanja',
    signer: 'Potpis u mejlu',
    save: 'Sačuvaj',
    saved: 'Sačuvano.',
    privacy: 'Politika privatnosti',
    terms: 'Uslovi korišćenja',
    source: 'Izvorni kod (AGPL-3.0)',
    delete: 'Obriši moje podatke',
    deleteConfirm: 'Brišemo ime, telefon i spisak prijava sa ovog telefona, i sve tvoje prijave sa servera koje još nisu javne. Objavljeni podaci su već anonimni.',
    deleteYes: 'Obriši',
    deleted: 'Podaci su obrisani.',
    cancel: 'Otkaži',
  },

  errors: {
    generic: 'Nešto nije u redu. Pokušaj ponovo.',
    network: 'Nema veze sa serverom. Proveri internet i pokušaj ponovo.',
    outside: 'Za sada radimo samo u Beogradu.',
    noGps: 'Ne možemo da odredimo lokaciju. Izađi na otvoreno ili upiši adresu.',
    lowAccuracy: (m: number) => `Lokacija nije dovoljno precizna (±${m} m). Sačekaj par sekundi na otvorenom.`,
    mocked: 'Lažna lokacija nije dozvoljena.',
    rateLimit: 'Previše prijava za kratko vreme. Pokušaj kasnije.',
    clock: 'Vreme na telefonu nije tačno. Uključi automatsko vreme.',
    integrity: 'Ovaj telefon nije prošao proveru bezbednosti.',
  },
} as const;
