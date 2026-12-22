import { OPERATOR } from '@prijavi/shared';
import { PRELAUNCH } from '@/lib/prelaunch';
import PreLaunchNotice from '../PreLaunchNotice';

// DRAFT for the lawyer's review (see README, "Before launch").
export const metadata = { title: 'Uslovi korišćenja — Prijavi To' };

export default function Terms() {
  if (PRELAUNCH) return <PreLaunchNotice title="Uslovi korišćenja" />;
  return (
    <main className="prose">
      <h1>Uslovi korišćenja</h1>
      <p className="note">Aplikacija Prijavi To i sajt prijavi.to. Verzija 1.0.</p>

      <h2>Šta aplikacija radi</h2>
      <p>
        Aplikacija pomaže da napraviš potpunu prijavu nepropisnog parkiranja i otvara je u tvom mejl programu. Prijavu
        šalješ ti, u svoje ime, nadležnim gradskim službama. {OPERATOR.name} ne šalje prijave, ne izriče kazne i ne
        odlučuje da li je prekršaj učinjen. O tome odlučuju isključivo nadležni organi.
      </p>

      <h2>Tvoje obaveze</h2>
      <ul>
        <li>Prijavljuješ samo ono što si lično video, tačno i bez preuveličavanja.</li>
        <li>Ne objavljuješ slike vozila i tablica na društvenim mrežama ili bilo gde drugde.</li>
        <li>Ne slikaš ljude kada to nije neophodno i ne ulaziš u sukob sa vozačima.</li>
        <li>Ne koristiš aplikaciju da bi uznemiravao/la određenu osobu.</li>
      </ul>
      <p>Prijave koje očigledno krše ova pravila ne ulaze u javnu statistiku.</p>

      <h2>Bez garancije</h2>
      <p>
        Trudimo se da adresa, vreme i koordinate budu tačni, ali proveri prijavu pre slanja. Ne garantujemo da će nadležni
        organi postupiti po prijavi.
      </p>

      <h2>Kontakt</h2>
      <p>
        {OPERATOR.name}, {OPERATOR.address}, <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>.
      </p>
    </main>
  );
}
