import Link from 'next/link';
import LiveNumbers from './LiveNumbers';
import StoreButtons from './StoreButtons';

export default function Landing() {
  return (
    <main className="landing">
      <section className="hero">
        <div>
          <h1>Prijavi opasno parkiranje za manje od minuta.</h1>
          <p className="lead">
            Auto na trotoaru, na pešačkom prelazu, ispred rampe za kolica? Slikaj ga, a aplikacija popunjava adresu,
            vreme i lokaciju. Prijavu šalješ ti, sa svog mejla, direktno gradskim službama.
          </p>
          <StoreButtons />
          <p className="note">Besplatno. Bez registracije. Za sada samo u Beogradu.</p>
        </div>
        <Phone />
      </section>

      <section id="kako-radi">
        <h2>Kako radi</h2>
        <ol className="steps">
          <li>
            <strong>Slikaj</strong>
            <span>Jedna do četiri slike na kojima se vide tablica i mesto prekršaja.</span>
          </li>
          <li>
            <strong>Izaberi prekršaj</strong>
            <span>Adresu, vreme i koordinate popunjavamo umesto tebe. Ti samo proveriš.</span>
          </li>
          <li>
            <strong>Pošalji sa svog mejla</strong>
            <span>Prijava ide Servisnom centru Grada Beograda i inspekciji, dok je vozilo još tu.</span>
          </li>
        </ol>
      </section>

      <section>
        <h2>Zašto to menja stvari</h2>
        <div className="cards">
          <div className="card">
            <strong>Komunalna milicija izlazi po prijavi</strong>
            <p>Kaznu mogu da napišu samo kad vide prekršaj na licu mesta. Zato je brza i potpuna prijava ono što radi.</p>
          </div>
          <div className="card">
            <strong>Vidi se ko odgovara, a ko ćuti</strong>
            <p>Posle 72 sata te pitamo da li ti se neko javio. Odgovore objavljujemo po opštinama, svakog meseca.</p>
          </div>
          <div className="card">
            <strong>Ponovljene prijave traže trajno rešenje</strong>
            <p>Za ulice gde se prijave ponavljaju tražimo stubiće ili „Oko sokolovo“, a ne samo još jednu kaznu.</p>
          </div>
        </div>
      </section>

      <LiveNumbers />

      <section>
        <h2>Bez tablica, bez slika, bez tvog imena</h2>
        <p>
          Slike i tablica idu samo u tvoj mejl gradskim službama. Mi čuvamo samo anonimnu statistiku, a objavljujemo je
          48 sati posle prijave, na nivou ulice. <Link href="/privatnost">Politika privatnosti</Link>
        </p>
      </section>

      <section className="cta">
        <h2>Preuzmi aplikaciju</h2>
        <StoreButtons />
      </section>
    </main>
  );
}

/** Simple drawing of the app's home screen. */
function Phone() {
  return (
    <div className="phone" aria-hidden="true">
      <div className="screen">
        <div className="bar">Prijavi To</div>
        <div className="big">Prijavi vozilo</div>
        <div className="row">
          <span className="ghost">Mapa grada</span>
          <span className="ghost">Podešavanja</span>
        </div>
        <div className="label">MOJE PRIJAVE</div>
        <div className="item"><b>Na trotoaru</b><i>Njegoševa 12, Vračar</i><i>Milicija je izašla</i></div>
        <div className="item"><b>Na pešačkom prelazu</b><i>Bulevar kralja Aleksandra 73</i><i>Čeka se odgovor</i></div>
      </div>
    </div>
  );
}
