import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { competitions, getCompetition } from "@/lib/data";
import { shortDeadline, truncate } from "@/lib/format";
import { CompetitionAtlas } from "./competition-atlas";
import styles from "./competition-detail.module.css";

type DetailPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return competitions.map((competition) => ({ id: competition.id }));
}

export async function generateMetadata({
  params,
}: DetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const competition = getCompetition(id);

  if (!competition) {
    return { title: "Wettbewerb nicht gefunden" };
  }

  const description = truncate(competition.blurb, 155);

  return {
    title: competition.name,
    description,
    alternates: { canonical: `/wettbewerb/${competition.id}` },
    openGraph: {
      title: competition.name,
      description,
      type: "website",
      url: `/wettbewerb/${competition.id}`,
    },
  };
}

function formatReviewDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return "Prüfdatum offen";

  return new Intl.DateTimeFormat("de-DE", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}-01T12:00:00Z`));
}

export default async function CompetitionDetailPage({ params }: DetailPageProps) {
  const { id } = await params;
  const competition = getCompetition(id);

  if (!competition) notFound();

  return (
    <main id="main-content" className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Brotkrümelnavigation">
        <Link href="/register">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <path d="m11.5 4-6 6 6 6M6 10h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
          </svg>
          Zurück ins Register
        </Link>
        <span aria-hidden="true">/</span>
        <span>{competition.category.short}</span>
      </nav>

      <CompetitionAtlas
        competition={competition}
        deadlineText={shortDeadline(
          competition.nextDeadline?.iso,
          "Genauer Termin noch offen",
        )}
        reviewDate={formatReviewDate(competition.trust.geprueft)}
        sourceUrl={competition.url || competition.trust.quelle}
      />
    </main>
  );
}
