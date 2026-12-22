import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { OPERATOR, SOURCE_URL } from '@prijavi/shared';
import { PRELAUNCH } from '@/lib/prelaunch';
import './globals.css';

export const metadata: Metadata = {
  title: 'Prijavi To — opasno parkiranje u Beogradu',
  description:
    'Prijavi nepropisno parkirano vozilo za manje od minuta. Javna mapa prijava i statistika odgovora gradskih službi.',
  openGraph: {
    title: 'Prijavi To — opasno parkiranje u Beogradu',
    description: 'Slikaj, izaberi prekršaj, pošalji sa svog mejla. Za manje od minuta.',
    url: 'https://prijavi.to',
    siteName: 'Prijavi To',
    locale: 'sr_RS',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="sr-Latn">
      <body>
        <header className="site">
          <Link href="/" className="brand">Prijavi To</Link>
          <nav>
            <Link href="/#kako-radi">Kako radi</Link>
            <Link href="/mapa">Mapa</Link>
            <Link href="/otvoreni-podaci">Otvoreni podaci</Link>
            <Link href="/privatnost">Privatnost</Link>
            <Link href="/uslovi">Uslovi</Link>
          </nav>
        </header>
        {children}
        <footer className="site">
          {PRELAUNCH ? (
            'Prijavi To · prijavi.to'
          ) : (
            <>
              {OPERATOR.name} · {OPERATOR.address} · <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
            </>
          )}
          <br />
          Podaci o ulicama i granicama opština: © OpenStreetMap saradnici. ·{' '}
          <a href={SOURCE_URL}>Izvorni kod</a> (AGPL-3.0)
        </footer>
      </body>
    </html>
  );
}
