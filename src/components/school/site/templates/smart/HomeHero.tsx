/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { formatSchoolDayMonth } from "@/lib/format";
import type { HomeHeroProps } from "../types";

const LIME = "#C8F169";
const INK = "#0A0F1F";
const label = { fontSize: 14, fontWeight: 700 } as const;

/**
 * Bento grid: a dark tile with the name and buttons, two count tiles, the picture and the next event.
 * Without a picture its tile keeps its colour; without an event the picture takes the event's cell too.
 */
export default async function HomeHero({ school, stats, picture, nextEvent, locale }: HomeHeroProps) {
  const t = await getTranslations("school");
  const pictureStyle = nextEvent ? undefined : { gridColumn: "span 2" };
  return (
    <section className="t-wrap">
      <div className="t-bento">
        <div className="t-tile" style={{ gridColumn: 1, gridRow: "1 / span 2", background: INK, color: "#ffffff" }}>
          <div aria-hidden="true" className="t-gridbg" />
          {school.city ? <span className="t-chip" style={{ position: "relative" }}>{school.city}</span> : <span />}
          <div style={{ position: "relative" }}>
            <h1 className="t-h1">{school.name}</h1>
            {school.description && <p className="t-lead">{school.description}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Link className="t-btn" href="/exams" style={{ background: LIME, color: INK }}>{t("seeExams")}</Link>
              <Link className="t-btn" href="/contact" style={{ background: "rgba(255,255,255,.1)", color: "#ffffff", border: "1px solid rgba(255,255,255,.25)" }}>
                {t("contactSchool")}
              </Link>
            </div>
          </div>
        </div>
        <div className="t-tile" style={{ background: "var(--accent)", color: "var(--on)" }}>
          <span style={label}>{t("statTeachers")}</span>
          <span className="t-statn">{stats.teachers}</span>
        </div>
        <div className="t-tile" style={{ background: "#ffffff", border: "1px solid #E4E7F0" }}>
          <span style={{ ...label, color: "#5B6280" }}>{t("statExams")}</span>
          <div>
            <div className="t-statn">{stats.exams}</div>
            {stats.exams > 0 && <Link className="t-link" href="/exams">{t("seeAll")} <span aria-hidden="true">→</span></Link>}
          </div>
        </div>
        {picture
          ? <img className="t-tile t-heroimg t-cover" src={picture.url} alt="" width={picture.width} height={picture.height} style={pictureStyle} />
          : <div aria-hidden="true" className="t-tile t-heroimg t-cover" style={pictureStyle} />}
        {nextEvent && (
          <Link href="/events" className="t-tile" style={{ background: LIME, color: INK, textDecoration: "none" }}>
            <span style={{ fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".08em" }}>
              {t("nextEvent", { date: formatSchoolDayMonth(nextEvent.startsAt, locale) })}
            </span>
            <span className="t-title" style={{ fontSize: 24, margin: 0 }}>{nextEvent.title}</span>
            <span style={label}>{nextEvent.location || t("allEvents")} <span aria-hidden="true">→</span></span>
          </Link>
        )}
      </div>
    </section>
  );
}
