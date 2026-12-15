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

/** Schools are in Kyrgyzstan: their public pages show dates and times there, whoever renders them. */
export const SCHOOL_TIME_ZONE = "Asia/Bishkek";

/** "12 Dec 2026" in the school's time zone and the page's language. */
export function formatSchoolDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { timeZone: SCHOOL_TIME_ZONE, day: "numeric", month: "long", year: "numeric" })
    .format(new Date(iso));
}

/** When an event happens: "12 Dec 2026, 10:00 – 12:00", or only dates for all-day events. */
export function formatEventWhen(ev: { startsAt: string; endsAt: string | null; allDay: boolean }, locale: string) {
  const fmt = new Intl.DateTimeFormat(locale, {
    timeZone: SCHOOL_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(ev.allDay ? {} : { hour: "2-digit", minute: "2-digit" }),
  });
  const start = new Date(ev.startsAt);
  return ev.endsAt ? fmt.formatRange(start, new Date(ev.endsAt)) : fmt.format(start);
}

/** Day and short month for a calendar badge, e.g. { day: "12", month: "Dec" }. */
export function eventBadge(iso: string, locale: string) {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: SCHOOL_TIME_ZONE, ...o }).format(d);
  return { day: part({ day: "numeric" }), month: part({ month: "short" }).replace(".", "") };
}

/** "12 Dec 2026, 09:30" in the school's time zone and the page's language. */
export function formatSchoolDateTime(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: SCHOOL_TIME_ZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

/** "12 Dec" in the school's time zone and the page's language. */
export function formatSchoolDayMonth(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { timeZone: SCHOOL_TIME_ZONE, day: "numeric", month: "short" }).format(new Date(iso));
}

/** An exam code as people read it: K7M2QX → K7M-2QX. */
export function formatExamCode(code: string) {
  return code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code;
}
