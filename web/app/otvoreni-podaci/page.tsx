'use client';

import { useState } from 'react';
import { getViolation } from '@prijavi/shared';
import { getAllReports } from '@/lib/data';

const FOLLOWUP: Record<string, string> = {
  unanswered: 'nije javljeno',
  replied: 'odgovorili su',
  officer_came: 'milicija je izašla',
  no_reply: 'bez odgovora',
};

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function OpenData() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const download = async () => {
    setBusy(true);
    setError(false);
    try {
      const rows = await getAllReports();
      const header = ['sat', 'opstina', 'ulica', 'osm_id_ulice', 'prekrsaj', 'opasno', 'ishod'];
      const lines = rows.map((r) =>
        [
          r.hour,
          r.municipality,
          r.street_name,
          r.street_osm_id,
          getViolation(r.violation_type)?.label ?? r.violation_type,
          r.serious ? 'da' : 'ne',
          FOLLOWUP[r.followup] ?? r.followup,
        ].map(csvCell).join(','),
      );
      const blob = new Blob(['\uFEFF' + [header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `prijavi-to-otvoreni-podaci-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="prose">
      <h1>Otvoreni podaci</h1>
      <p>
        Sve objavljene prijave u jednoj CSV datoteci, pod licencom{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.sr_LATN">CC BY 4.0</a>. Slobodno ih koristite uz
        navođenje izvora „Prijavi To (prijavi.to)“.
      </p>
      <p>Šta datoteka sadrži i šta ne sadrži:</p>
      <ul>
        <li>Samo prijave čiji je mejl poslat i čiji je telefon prošao proveru, 48 sati posle prijave.</li>
        <li>Mesto na nivou dela ulice (OpenStreetMap), vreme zaokruženo na sat.</li>
        <li>Nema tablica, slika, tačnih koordinata ni podataka o osobi koja je prijavila.</li>
        <li>Ishod je ono što je građanin javio 72 sata posle prijave.</li>
      </ul>
      <button className="btn" onClick={download} disabled={busy}>
        {busy ? 'Pripremamo…' : 'Preuzmi CSV'}
      </button>
      {error ? <p className="note">Preuzimanje nije uspelo. Pokušaj kasnije.</p> : null}
    </main>
  );
}
