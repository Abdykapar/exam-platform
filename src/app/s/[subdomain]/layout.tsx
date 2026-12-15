import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getPublicSchool, getSiteOverview, isNotFound, mainOrigin } from "@/lib/server-api";
import { INK, schoolTheme, templateOf } from "@/components/school/site/theme";
import { TEMPLATES, type SiteInfo } from "@/components/school/site/templates";
import "@/styles/school/base.css";
import "@/styles/school/classic.css";
import "@/styles/school/smart.css";
import "@/styles/school/prestige.css";
import "@/styles/school/playful.css";

type Params = { params: Promise<{ subdomain: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await getPublicSchool((await params).subdomain);
  if (!r.ok) return {};
  const { school } = r.data;
  return {
    title: { default: school.name, template: `%s — ${school.name}` },
    description: school.description.slice(0, 160) || undefined,
  };
}

/** A school's public site, served at <subdomain>.bilim.biz (see src/proxy.ts). */
export default async function SchoolLayout({ children, params }: Params & { children: ReactNode }) {
  const { subdomain } = await params;
  const [r, overview] = await Promise.all([getPublicSchool(subdomain), getSiteOverview(subdomain)]);
  if (isNotFound(r)) notFound();
  const t = await getTranslations("school");
  const main = await mainOrigin();

  if (!r.ok) {
    const ts = await getTranslations("states");
    return (
      <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-lg font-extrabold">{ts("errorTitle")}</p>
        <p className="text-sm text-ink-600">{ts("errorGeneric")}</p>
      </div>
    );
  }

  const { school } = r.data;
  const id = templateOf(school);
  const { Header, Footer, fontClass } = TEMPLATES[id];
  // Sections without content stay out of the menu
  const has = overview.ok ? overview.data.sections : { news: false, events: false, gallery: false, staff: false };
  const site: SiteInfo = {
    school,
    mainOrigin: main,
    nav: [
      { href: "/", label: t("home"), show: true },
      { href: "/news", label: t("news"), show: has.news },
      { href: "/events", label: t("events"), show: has.events },
      { href: "/exams", label: t("exams"), show: true },
      { href: "/gallery", label: t("gallery"), show: has.gallery },
      { href: "/staff", label: t("staff"), show: has.staff },
      { href: "/contact", label: t("contact"), show: true },
    ].filter(n => n.show).map(({ href, label }) => ({ href, label })),
  };
  return (
    <div className={`t th-${id} ${fontClass}`} style={schoolTheme(school.primaryColor, INK[id])}>
      <Header site={site} />
      <main className="t-main">{children}</main>
      <Footer site={site} />
    </div>
  );
}
