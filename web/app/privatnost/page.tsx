import { OPERATOR } from '@prijavi/shared';
import { PRELAUNCH } from '@/lib/prelaunch';
import PreLaunchNotice from '../PreLaunchNotice';

// DRAFT for the lawyer's review (see README, "Before launch").
export const metadata = { title: 'Politika privatnosti — Prijavi To' };

export default function Privacy() {
  if (PRELAUNCH) return <PreLaunchNotice title="Politika privatnosti" />;
  return (
    <main className="prose">
      <h1>Politika privatnosti</h1>
      <p className="note">Aplikacija Prijavi To i sajt prijavi.to. Verzija 1.0.</p>

      <h2>Ko obrađuje podatke</h2>
      <p>
        Rukovalac podacima je {OPERATOR.name}, {OPERATOR.address}, MB {OPERATOR.mb}, PIB {OPERATOR.pib}. Za sva pitanja o
        podacima piši na <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
      </p>

      <h2>Ukratko</h2>
      <ul>
        <li>Prijavu šalješ ti, sa svog mejl naloga, direktno gradskim službama. Mi taj mejl ne šaljemo i ne čitamo.</li>
        <li>Slike, registarska oznaka i napomena idu samo u tvoj mejl. Nikada ne stižu na naš server.</li>
        <li>Na našem serveru čuvamo samo anonimne podatke o prijavi, opisane ispod.</li>
        <li>Javno objavljujemo samo statistiku, 48 sati posle prijave, na nivou dela ulice i sata.</li>
      </ul>

      <h2>Šta čuvamo na serveru i zašto</h2>
      <table>
        <thead>
          <tr><th>Podatak</th><th>Zašto</th><th>Koliko dugo</th></tr>
        </thead>
        <tbody>
          <tr><td>Broj prijave, vreme, vrsta prekršaja, broj slika</td><td>Javna statistika i provera prijave</td><td>Dok postoji servis</td></tr>
          <tr><td>Tačne koordinate i preciznost lokacije</td><td>Utvrđivanje ulice i mesta gde se prijave ponavljaju</td><td>12 meseci, zatim ostaje samo deo ulice</td></tr>
          <tr><td>Otisci slika (SHA-256)</td><td>Dokaz da slike nisu menjane; iz otiska se slika ne može rekonstruisati</td><td>Dok postoji servis</td></tr>
          <tr><td>Ključ uređaja (otisak slučajnog broja aplikacije)</td><td>Ograničenje broja prijava i brisanje tvojih podataka na zahtev</td><td>90 dana</td></tr>
          <tr><td>Rezultat provere uređaja (Google Play Integrity, Apple App Attest)</td><td>Zaštita od lažnih prijava</td><td>Dok postoji servis</td></tr>
          <tr><td>Tvoj odgovor na pitanje posle 72 sata</td><td>Javna statistika odgovora gradskih službi</td><td>Dok postoji servis</td></tr>
        </tbody>
      </table>
      <p>
        Ne čuvamo tvoje ime, telefon, mejl adresu, kontakte ni slike. Ime i telefon za potpis u mejlu ostaju samo na tvom
        telefonu.
      </p>

      <h2>Pravni osnov</h2>
      <p>
        Podatke obrađujemo na osnovu tvog pristanka, koji daješ pri prvom pokretanju aplikacije (Zakon o zaštiti podataka o
        ličnosti, član 12. stav 1. tačka 1). Pristanak možeš da opozoveš u bilo kom trenutku brisanjem podataka u
        aplikaciji (Podešavanja → Obriši moje podatke) ili mejlom na adresu iznad.
      </p>

      <h2>Ko još ima pristup</h2>
      <ul>
        <li>Supabase (server i baza podataka, region Evropska unija) kao obrađivač, po ugovoru o obradi.</li>
        <li>Google (Android) i Apple (iPhone) proveravaju da li je aplikacija originalna i telefon ispravan.</li>
        <li>Gradske službe dobijaju tvoju prijavu samo iz tvog mejla, ne od nas.</li>
      </ul>

      <h2>Tvoja prava</h2>
      <p>
        Imaš pravo na pristup, ispravku, brisanje i ograničenje obrade podataka, pravo na prigovor i pravo da povučeš
        pristanak. Imaš pravo i da podneseš pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o
        ličnosti (poverenik.rs).
      </p>
      <p>
        Brisanje u aplikaciji uklanja sve tvoje prijave koje još nisu javne i odvaja ključ uređaja od ostalih. Objavljeni
        podaci su već anonimni i ne mogu se povezati sa tobom.
      </p>

      <h2>Javni podaci</h2>
      <p>
        Na sajtu i u aplikaciji objavljujemo: deo ulice, opštinu, vrstu prekršaja, vreme zaokruženo na sat i ishod.
        Nikada ne objavljujemo slike, tablice, tačne koordinate ni bilo šta što otkriva ko je prijavio.
      </p>
    </main>
  );
}
