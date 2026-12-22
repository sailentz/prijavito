'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getStats } from '@/lib/data';

/** Three headline numbers for the current month; hidden until there is data. */
export default function LiveNumbers() {
  const [n, setN] = useState<{ reports: number; known: number; answered: number; noReply: number } | null>(null);

  useEffect(() => {
    getStats()
      .then((rows) => {
        const month = rows[0]?.month;
        const cur = rows.filter((r) => r.month === month);
        if (!cur.length) return;
        setN(
          cur.reduce(
            (t, r) => ({
              reports: t.reports + r.reports,
              known: t.known + r.with_followup,
              answered: t.answered + r.answered,
              noReply: t.noReply + r.no_reply,
            }),
            { reports: 0, known: 0, answered: 0, noReply: 0 },
          ),
        );
      })
      .catch(() => undefined);
  }, []);

  if (!n) return null;
  const pct = (a: number) => (n.known ? `${Math.round((100 * a) / n.known)}%` : '–');
  return (
    <section className="band">
      <h2>Ovog meseca</h2>
      <div className="numbers">
        <div><strong>{n.reports}</strong><span>prijava</span></div>
        <div><strong>{pct(n.answered)}</strong><span>dobilo odgovor u 72 h</span></div>
        <div><strong>{pct(n.noReply)}</strong><span>bez ikakvog odgovora</span></div>
      </div>
      <p><Link href="/mapa">Pogledaj mapu i opštine →</Link></p>
    </section>
  );
}
