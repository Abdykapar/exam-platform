/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import { getTranslations } from "next-intl/server";
import { HeroButtons } from "../parts";
import type { HomeHeroProps } from "../types";

/** Tint gradient: city chip, name, description, buttons and two counts; the picture on the right. */
export default async function HomeHero({ school, stats, picture }: HomeHeroProps) {
  const t = await getTranslations("school");
  return (
    <section className="t-hero">
      <div className="t-wrap t-heroin">
        <div style={{ flex: "1 1 460px", minWidth: 0 }}>
          {school.city && <span className="t-chip"><span aria-hidden="true" className="t-dot" />{school.city}</span>}
          <h1 className="t-h1">{school.name}</h1>
          {school.description && <p className="t-lead">{school.description}</p>}
          <HeroButtons primary="t-btn t-btn-primary" secondary="t-btn t-btn-ghost" gap={12} />
          <div className="t-stats">
            <div><div className="t-statn">{stats.teachers}</div><div className="t-statk">{t("statTeachers")}</div></div>
            <div><div className="t-statn">{stats.exams}</div><div className="t-statk">{t("statExams")}</div></div>
          </div>
        </div>
        {picture && (
          <div style={{ flex: "1 1 420px", minWidth: 0 }}>
            <img className="t-heroimg t-cover" src={picture.url} alt="" width={picture.width} height={picture.height} />
          </div>
        )}
      </div>
    </section>
  );
}
