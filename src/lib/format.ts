/** 125 → "02:05", 3725 → "1:02:05" */
export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatDate(iso?: string) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
}

/** "Dec 5, 2026, 09:30" in the viewer's time zone */
export function formatDateTime(iso?: string | null) {
  return iso
    ? new Date(iso).toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";
}

export const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Safe file name that keeps non-Latin letters: "9Б класс" → "9Б-класс" */
export function fileSafe(name: string) {
  return name.trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "-").slice(0, 80);
}

/** Levels the exams API can filter by (?difficulty=). Shared by the home search and the catalogue. */
export const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
