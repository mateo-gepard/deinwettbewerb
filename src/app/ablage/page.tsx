import type { Metadata } from "next";
import { primaryCompetitions } from "@/lib/data";
import { ArchiveClient } from "./archive-client";

export const metadata: Metadata = {
  title: "Ablage",
  description:
    "Gespeicherte Wettbewerbe mit Fristen und offenen Terminen im Überblick.",
};

export default function ArchivePage() {
  return <ArchiveClient competitions={primaryCompetitions} />;
}
