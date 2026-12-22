'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { getHotspots, getSegments, getStats, STORE_LINKS, type Hotspot, type MunicipalityStat, type Segment } from '@/lib/data';

const SegmentMap = dynamic(() => import('./SegmentMap'), { ssr: false });

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((100 * a) / b)}%` : '–');
const monthName = (iso: string) => {
  const months = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
  const [y, m] = iso.split('-').map(Number);
  return `${months[m - 1]} ${y}.`;
};

export default function Home() {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [stats, setStats] = useState<MunicipalityStat[] | null>(null);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([getSegments(), getStats(), getHotspots()])
      .then(([s, st, h]) => {
        setSegments(s);
        setStats(st);
        setHotspots(h);
      })
      .catch(() => setError(true));
  }, []);

  const latest = stats?.[0]?.month;
  const current = stats?.filter((s) => s.month === latest) ?? [];
  const totals = current.reduce(
    (t, r) => ({ reports: t.reports + r.reports, followup: t.followup + r.with_followup, answered: t.answered + r.answered }),
    { reports: 0, followup: 0, answered: 0 },
  );

  return (
    <main>
      <h1>Opasno parkiranje u Beogradu</h1>
      <p className="lead">
        Prijavi nepropisno parkirano vozilo za manje od minuta. Prijavu šalješ ti, sa svog mejla, gradskim službama.
        Ovde objavljujemo gde se prijave ponavljaju i da li neko odgovara. Bez tablica i slika, 48 sati posle prijave.
      </p>
      {STORE_LINKS.ios || STORE_LINKS.android ? (
        <div className="stores">
          {STORE_LINKS.ios ? <a className="btn" href={STORE_LINKS.ios}>Preuzmi za iPhone</a> : null}
          {STORE_LINKS.android ? <a className="btn" href={STORE_LINKS.android}>Preuzmi za Android</a> : null}
        </div>
      ) : null}

      {error ? <p className="note">Podaci trenutno nisu dostupni. Pokušaj kasnije.</p> : null}

      <h2>Mapa prijava, poslednjih 90 dana</h2>
      <SegmentMap segments={segments} />

      <h2>{latest ? `Odgovori po opštinama, ${monthName(latest)}` : 'Odgovori po opštinama'}</h2>
      {current.length === 0 ? (
        <p className="note">Još nema objavljenih prijava.</p>
      ) : (
        <>
          <p>
            Ukupno <strong>{totals.reports}</strong> prijava. Odgovoreno u roku od 72 sata:{' '}
            <strong>{pct(totals.answered, totals.followup)}</strong> (od prijava za koje su građani javili ishod).
          </p>
          <table>
            <thead>
              <tr>
                <th>Opština</th>
                <th className="num">Prijava</th>
                <th className="num">Odgovoreno u 72 h</th>
                <th className="num">Milicija izašla</th>
                <th className="num">Bez odgovora</th>
              </tr>
            </thead>
            <tbody>
              {current.map((r) => (
                <tr key={r.municipality ?? '?'}>
                  <td>{r.municipality ?? 'Nepoznato'}</td>
                  <td className="num">{r.reports}</td>
                  <td className="num">{pct(r.answered, r.with_followup)}</td>
                  <td className="num">{pct(r.officer_came, r.with_followup)}</td>
                  <td className="num">{pct(r.no_reply, r.with_followup)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>Ulice gde se prijave ponavljaju, poslednjih 30 dana</h2>
      {hotspots.length === 0 ? (
        <p className="note">Još nema podataka.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Ulica</th><th>Opština</th><th className="num">Prijava</th></tr>
          </thead>
          <tbody>
            {hotspots.map((h) => (
              <tr key={h.street_osm_id}>
                <td>{h.street_name ?? '–'}</td>
                <td>{h.municipality ?? '–'}</td>
                <td className="num">{h.reports}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="note">
        Ulicama sa 10 i više prijava za 30 dana šaljemo predlog trajnog rešenja Sekretarijatu za saobraćaj i opštini:
        stubiće ili uključivanje u rute „Oko sokolovo“.
      </p>
    </main>
  );
}
