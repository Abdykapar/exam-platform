/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import { getTranslations } from "next-intl/server";
import { HeroButtons } from "../parts";
import type { HomeHeroProps } from "../types";

/** Navy hero with the picture in a gold frame, then a white band of counts overlapping it. */
export default async function HomeHero({ school, stats, picture }: HomeHeroProps) {
  const t = await getTranslations("school");
  const counts = [
    { n: stats.teachers, label: t("statTeachers") },
    { n: stats.exams, label: t("statExams") },
    // Only counts there is something behind
    ...(stats.events ? [{ n: stats.events, label: t("statEvents") }] : []),
    ...(stats.albums ? [{ n: stats.albums, label: t("statAlbums") }] : []),
  ];
  return (
    <>
      <section className="t-navy">
        <div className="t-wrap t-heroin">
          <div style={{ flex: "1 1 460px", minWidth: 0 }}>
            {school.city && <div className="t-eyebrow" style={{ color: "var(--accent)" }}>{school.city}</div>}
            <h1 className="t-h1">{school.name}</h1>
            {school.description && <p className="t-lead">{school.description}</p>}
            <HeroButtons primary="t-btn t-btn-primary" secondary="t-btn t-btn-ghost" gap={12} />
          </div>
          {picture && (
            <div style={{ flex: "1 1 420px", minWidth: 0 }} className="t-frame">
              <img className="t-heroimg t-cover" src={picture.url} alt="" width={picture.width} height={picture.height} />
            </div>
          )}
        </div>
      </section>
      <section className="t-wrap">
        <div className="t-band">
          {counts.map(c => (
            <div key={c.label}><div className="t-statn">{c.n}</div><div className="t-statk">{c.label}</div></div>
          ))}
        </div>
      </section>
    </>
  );
}
