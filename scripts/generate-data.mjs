import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = resolve(here, "../clean_competition_db/exports/competitions.clean.json");
const targetPath = resolve(here, "../src/data/competitions.generated.json");

const source = JSON.parse(await readFile(sourcePath, "utf8"));

const projected = source.map((competition) => ({
  id: competition.id,
  name: competition.name,
  acronym: competition.akronym ?? null,
  org: competition.org,
  cat: competition.cat,
  category: competition.category,
  blurb: competition.blurb,
  tags: competition.tags ?? [],
  fitTags: competition.fitTags ?? [],
  fitWeights: competition.fitWeights ?? {},
  kind: competition.kind,
  effort: competition.effort,
  effortLabel: competition.effortLabel,
  region: competition.region,
  regionLabel: competition.regionLabel,
  modus: competition.modus ?? [],
  modusLabel: competition.modusLabel,
  audience: competition.audience ?? [],
  audienceLabel: competition.audienceLabel,
  gradeLabel: competition.gradeLabel,
  deadlineLabel: competition.deadlineLabel,
  nextDeadline: competition.nextDeadline,
  prize: competition.prize,
  format: competition.format,
  url: competition.url,
  website: competition.website,
  facets: competition.facets,
  funnel: competition.funnel ?? [],
  participantsTotal: competition.participantsTotal ?? null,
  participantsFinal: competition.participantsFinal ?? null,
  verified: competition.verified ?? false,
  isVariant: competition.isVariant ?? false,
  variantOf: competition.variantOf ?? null,
  trust: competition.trust ?? {},
}));

await mkdir(dirname(targetPath), { recursive: true });
await writeFile(targetPath, `${JSON.stringify(projected)}\n`, "utf8");
console.log(`Prepared ${projected.length} competitions for the website.`);
