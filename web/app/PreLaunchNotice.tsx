/** Shown in place of the privacy policy and terms before launch. */
export default function PreLaunchNotice({ title }: { title: string }) {
  return (
    <main className="prose">
      <h1>{title}</h1>
      <p>
        Aplikacija Prijavi To još nije objavljena. Ovaj dokument biće objavljen ovde pre nego što aplikacija bude
        dostupna za preuzimanje.
      </p>
      <p>
        Do tada sajt ne prikuplja lične podatke: nema formulara, kolačića ni analitike. Mapa i statistika prikazuju
        samo anonimne, javne podatke.
      </p>
    </main>
  );
}
