import { STORE_LINKS } from '@/lib/data';

/**
 * Download buttons. Each one stays a grey "Uskoro" placeholder until its
 * store link is set in Vercel (NEXT_PUBLIC_APP_STORE_URL, NEXT_PUBLIC_PLAY_STORE_URL).
 * To use Apple's and Google's official badges instead, download them from
 * their marketing pages and put the images inside the links.
 */
export default function StoreButtons() {
  const stores = [
    { key: 'ios', label: 'App Store', note: 'za iPhone', url: STORE_LINKS.ios },
    { key: 'android', label: 'Google Play', note: 'za Android', url: STORE_LINKS.android },
  ];
  return (
    <div className="stores">
      {stores.map((s) =>
        s.url ? (
          <a key={s.key} className="store" href={s.url}>
            <small>Preuzmi na</small>
            <strong>{s.label}</strong>
          </a>
        ) : (
          <span key={s.key} className="store soon" aria-disabled="true">
            <small>Uskoro {s.note}</small>
            <strong>{s.label}</strong>
          </span>
        ),
      )}
    </div>
  );
}
