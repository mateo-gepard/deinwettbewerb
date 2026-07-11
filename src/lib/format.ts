export function daysUntil(iso?: string | null) {
  if (!iso) return null;
  const target = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.ceil((target.getTime() - today) / 86_400_000);
}

export function shortDeadline(iso?: string | null, fallback?: string) {
  const days = daysUntil(iso);
  if (days === null) return fallback || "Termin noch offen";
  if (days < 0) return "Termin wird aktualisiert";
  if (days === 0) return "Heute";
  if (days === 1) return "Noch 1 Tag";
  if (days <= 60) return `Noch ${days} Tage`;
  return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(`${iso}T12:00:00Z`),
  );
}

export function formatNumber(value?: number | null) {
  if (value == null) return null;
  return new Intl.NumberFormat("de-DE", { notation: value >= 10_000 ? "compact" : "standard" }).format(value);
}

export function truncate(text: string, length = 150) {
  if (text.length <= length) return text;
  const slice = text.slice(0, length);
  return `${slice.slice(0, Math.max(0, slice.lastIndexOf(" ")))} …`;
}
