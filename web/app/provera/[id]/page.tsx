'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { formatDateTimeSr, isReportId, normaliseReportId } from '@prijavi/shared';
import { verify, type Verification } from '@/lib/data';

/**
 * Public verification page linked from every report email:
 * prijavi.to/provera/BG-7K3Q2M
 */
export default function VerifyPage() {
  const params = useParams<{ id: string }>();
  const id = normaliseReportId(decodeURIComponent(params.id ?? ''));
  const [state, setState] = useState<'loading' | 'missing' | 'error' | Verification>('loading');

  useEffect(() => {
    if (!isReportId(id)) {
      setState('missing');
      return;
    }
    verify(id)
      .then((v) => setState(v ?? 'missing'))
      .catch(() => setState('error'));
  }, [id]);

  return (
    <main className="prose">
      <h1>Provera prijave {id}</h1>
      {state === 'loading' ? <p className="note">Proveravamo…</p> : null}
      {state === 'missing' ? <p>Prijava sa ovim brojem ne postoji.</p> : null}
      {state === 'error' ? <p>Provera trenutno nije dostupna. Pokušaj kasnije.</p> : null}
      {typeof state === 'object' ? (
        <>
          <div className="card">
            <p>
              <strong>Zabeleženo na serveru:</strong> {formatDateTimeSr(new Date(state.registeredAt))}
            </p>
            <p>
              <strong>Opština:</strong> {state.municipality ?? 'nepoznato'}
            </p>
            <p>
              <strong>Broj fotografija:</strong> {state.photoCount}
            </p>
            <p>
              <strong>Mejl poslat:</strong> {state.sent ? 'da' : 'nije potvrđeno'}
            </p>
            <p>
              <strong>Provera uređaja:</strong>{' '}
              {state.deviceVerified ? <span className="ok">prošla (originalna aplikacija, ispravan telefon)</span> : 'nije potvrđena'}
            </p>
          </div>
          <h2>Otisci fotografija (SHA-256)</h2>
          <p>
            Svaka fotografija iz mejla ima jedinstven otisak. Ako se otisak fotografije iz priloga poklapa sa otiskom ispod,
            fotografija je ista ona koja je napravljena u vreme prijave i nije menjana.
          </p>
          <ol>
            {state.photoHashes.map((h) => (
              <li key={h} className="mono">{h}</li>
            ))}
          </ol>
          <p className="note">
            Kako da proverite: na Mac ili Linux računaru <span className="mono">shasum -a 256 slika.jpg</span>, na Windows
            računaru <span className="mono">certutil -hashfile slika.jpg SHA256</span>.
          </p>
        </>
      ) : null}
    </main>
  );
}
