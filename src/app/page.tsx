import Image from "next/image";
import Link from "next/link";
import { HomeLastMatchLink } from "@/components/home-last-match-link";
import { PassMark } from "@/components/pass-mark";
import { primaryCompetitions } from "@/lib/data";
import { daysUntil, shortDeadline, truncate } from "@/lib/format";

export default function Home() {
  const upcoming = primaryCompetitions
    .filter((competition) => {
      const days = daysUntil(competition.nextDeadline?.iso);
      return competition.verified && days !== null && days >= 0;
    })
    .sort(
      (a, b) =>
        (daysUntil(a.nextDeadline.iso) ?? 9999) -
        (daysUntil(b.nextDeadline.iso) ?? 9999),
    )
    .slice(0, 4);

  return (
    <main id="main-content">
      <section className="home-hero page-shell page-shell--wide">
        <div className="home-copy">
          <p className="eyebrow">
            Wettbewerbe für Schule, Studium &amp; Ausbildung
          </p>
          <h1>
            <span className="home-title-line">Finde Wettbewerbe,</span>
            <span className="home-title-line home-title-line--accent">
              die zu dir passen.
            </span>
          </h1>
          <p className="home-lede">
            Beantworte sieben kurze Fragen zu deiner Situation, deinen
            Interessen und deiner Zeit. Danach siehst du teilnahmeberechtigte
            Wettbewerbe mit konkreten Passgründen und aktuellen Fristen.
          </p>

          <div className="path-selector" aria-label="Einstieg auswählen">
            <Link
              className="path-ticket path-ticket--project"
              href="/finden?weg=projekt"
            >
              <span className="path-ticket__number">01</span>
              <span className="path-ticket__copy">
                <strong>Ich habe bereits ein Projekt</strong>
                <small>
                  Idee, Projekt oder Prototyp passenden Wettbewerben zuordnen
                </small>
              </span>
              <span className="path-ticket__arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link
              className="path-ticket path-ticket--discover"
              href="/finden?weg=entdecken"
            >
              <span className="path-ticket__number">02</span>
              <span className="path-ticket__copy">
                <strong>Ich suche neue Möglichkeiten</strong>
                <small>Passende Themen, Formate und Aufwände entdecken</small>
              </span>
              <span className="path-ticket__arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <HomeLastMatchLink />
          </div>

          <Link className="home-register-link-mobile" href="/register">
            Wettbewerbsregister öffnen
          </Link>
        </div>

        <figure className="home-hero-art">
          <Image
            src="/images/hero-match-v3.png"
            alt="Ein junger Mensch sortiert ein Projektblatt in einen Fächer passender Wettbewerbe."
            width={1254}
            height={1254}
            priority
            sizes="(min-width: 1601px) 600px, (min-width: 1241px) 38vw, (min-width: 641px) 620px, 1px"
          />
        </figure>
      </section>

      <section
        className="method-stage page-shell"
        aria-labelledby="method-title"
      >
        <div className="method-heading">
          <p className="eyebrow">So entsteht deine Auswahl</p>
          <h2 id="method-title">Teilnahme, Passform und Frist im Überblick.</h2>
          <p className="lede">
            Zuerst prüfen wir, ob du teilnehmen kannst. Danach vergleichen wir
            deine Angaben mit Thema, Format, Ziel, Projektstand und Aufwand.
            Aktuelle Fristen werden separat angezeigt.
          </p>
        </div>

        <div className="alignment-sheet sheet">
          <PassMark className="alignment-mark" />
          <div className="alignment-row">
            <span className="alignment-index">A</span>
            <div>
              <strong>Teilnahmebedingungen</strong>
              <p>
                Ausbildungsstufe, Alter, Klasse und Region bestimmen, welche
                Wettbewerbe offenstehen.
              </p>
            </div>
            <span className="alignment-result">Teilnahme</span>
          </div>
          <div className="alignment-row">
            <span className="alignment-index">B</span>
            <div>
              <strong>Inhaltliche Passform</strong>
              <p>
                Thema, Format, Ziel, Projektstand und Aufwand bestimmen die
                Reihenfolge.
              </p>
            </div>
            <span className="alignment-result">Passform</span>
          </div>
          <div className="alignment-row">
            <span className="alignment-index">C</span>
            <div>
              <strong>Fristen und Termine</strong>
              <p>
                Die nächste Frist zeigt, welche Bewerbung oder Einreichung
                zuerst ansteht.
              </p>
            </div>
            <span className="alignment-result">Frist</span>
          </div>
        </div>
      </section>

      <section
        className="deadline-stage page-shell"
        aria-labelledby="deadline-title"
      >
        <div className="deadline-heading">
          <p className="eyebrow">Demnächst fällig</p>
          <h2 id="deadline-title">Vier Wettbewerbe mit aktueller Frist.</h2>
          <Link href="/register" className="button-quiet">
            Alle 300 Wettbewerbe
          </Link>
        </div>

        <div className="deadline-ledger">
          {upcoming.map((competition, index) => (
            <Link
              className="ledger-row"
              href={`/wettbewerb/${competition.id}`}
              key={competition.id}
            >
              <span className="ledger-row__number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="ledger-row__title">
                <span
                  className="category-dot"
                  style={
                    {
                      "--category-color": competition.category.color,
                    } as React.CSSProperties
                  }
                />
                <strong>{competition.name}</strong>
                <small>{truncate(competition.blurb, 110)}</small>
              </span>
              <span className="ledger-row__category">
                {competition.category.short}
              </span>
              <span className="deadline-tab">
                {shortDeadline(competition.nextDeadline.iso)}
              </span>
              <span className="ledger-row__arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
