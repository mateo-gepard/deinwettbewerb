import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="page-shell">
      <section className="empty-state notch">
        <p className="eyebrow">Fehler 404</p>
        <h1>Diese Seite wurde nicht gefunden.</h1>
        <p className="lede">
          Der Link ist möglicherweise veraltet oder die Adresse unvollständig. Auf der Startseite und im Register
          findest du alle verfügbaren Wettbewerbe.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 30 }}>
          <Link className="button-primary" href="/">
            Zur Startseite
          </Link>
          <Link className="button-quiet" href="/register">
            Alle Wettbewerbe
          </Link>
        </div>
      </section>
    </main>
  );
}
