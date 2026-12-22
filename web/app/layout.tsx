import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { OPERATOR, SOURCE_URL } from '@prijavi/shared';
import './globals.css';

export const metadata: Metadata = {
  title: 'Prijavi To — opasno parkiranje u Beogradu',
  description:
    'Prijavi nepropisno parkirano vozilo za manje od minuta. Javna mapa prijava i statistika odgovora gradskih službi.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="sr-Latn">
      <body>
        <header className="site">
          <Link href="/" className="brand">Prijavi To</Link>
          <nav>
            <Link href="/">Mapa</Link>
            <Link href="/otvoreni-podaci">Otvoreni podaci</Link>
            <Link href="/privatnost">Privatnost</Link>
            <Link href="/uslovi">Uslovi</Link>
          </nav>
        </header>
        {children}
        <footer className="site">
          {OPERATOR.name} · {OPERATOR.address} · <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
          <br />
          Podaci o ulicama i granicama opština: © OpenStreetMap saradnici. ·{' '}
          <a href={SOURCE_URL}>Izvorni kod</a> (AGPL-3.0)
        </footer>
      </body>
    </html>
  );
}
