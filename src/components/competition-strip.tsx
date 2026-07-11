import Link from "next/link";
import { SaveButton } from "@/components/save-button";
import { shortDeadline, truncate } from "@/lib/format";
import type { Competition, MatchResult } from "@/lib/types";

const TIER_LABELS: Record<MatchResult["tier"], string> = {
  top: "Sehr starke Passform",
  strong: "Starke Passform",
  solid: "Gute Grundlage",
  possible: "Einen Blick wert",
  weak: "Wenig Ausrichtung",
  browse: "Im Register",
};

export function CompetitionStrip({
  competition,
  match,
  index,
  compact = false,
}: {
  competition: Competition;
  match?: MatchResult;
  index?: number;
  compact?: boolean;
}) {
  return (
    <article
      className={`competition-strip${match ? " competition-strip--matched" : ""}${compact ? " competition-strip--compact" : ""}`}
      style={
        {
          "--category-color": competition.category.color,
          "--category-tint": competition.category.tint,
        } as React.CSSProperties
      }
    >
      <div className="competition-strip__tab">
        <span className="category-dot" />
        {competition.category.short}
      </div>

      {typeof index === "number" ? (
        <div className="competition-strip__index" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </div>
      ) : null}

      <div className="competition-strip__main">
        <div className="competition-strip__heading">
          <div>
            <p className="competition-strip__org">{competition.org}</p>
            <h3><Link href={`/wettbewerb/${competition.id}`}>{competition.name}</Link></h3>
          </div>
          <SaveButton competitionId={competition.id} competitionName={competition.name} variant="icon" />
        </div>

        {!compact ? <p className="competition-strip__blurb">{truncate(competition.blurb, 220)}</p> : null}

        {match?.reasons?.length ? (
          <ul className="match-reasons" aria-label="Gründe für die Passform">
            {match.reasons.slice(0, 2).map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
        ) : null}

        <div className="competition-strip__facts">
          <span>{competition.gradeLabel}</span>
          <span>{competition.effortLabel}er Aufwand</span>
          <span>{competition.modusLabel}</span>
          <span>{competition.regionLabel}</span>
        </div>
      </div>

      <div className="competition-strip__aside">
        {match ? (
          <div className={`match-word match-word--${match.tier}`}>
            <span>Passform</span>
            <strong>{TIER_LABELS[match.tier]}</strong>
          </div>
        ) : null}
        <span className="deadline-tab">{shortDeadline(competition.nextDeadline?.iso, "Termin offen")}</span>
        <Link className="strip-open-link" href={`/wettbewerb/${competition.id}`}>
          Details ansehen <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
