import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getPublicSchool, getSiteOverview, isNotFound, mainOrigin } from "@/lib/server-api";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import SchoolLogo from "@/components/school/SchoolLogo";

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
  // Sections without content stay out of the menu
  const has = overview.ok ? overview.data.sections : { news: false, events: false, gallery: false, staff: false };
  const nav = [
    { href: "/", label: t("home"), show: true },
    { href: "/news", label: t("news"), show: has.news },
    { href: "/events", label: t("events"), show: has.events },
    { href: "/exams", label: t("exams"), show: true },
    { href: "/gallery", label: t("gallery"), show: has.gallery },
    { href: "/staff", label: t("staff"), show: has.staff },
    { href: "/contact", label: t("contact"), show: true },
  ].filter(n => n.show);
  return (
    <div className="min-h-screen flex flex-col bg-ink-50" style={{ "--school": school.primaryColor } as React.CSSProperties}>
      <header className="bg-white border-b border-ink-200">
        <div className="h-1.5" style={{ background: "var(--school)" }} />
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/" className="flex items-center gap-3 min-w-0 mr-auto">
            <SchoolLogo school={school} className="w-11 h-11 rounded-xl border border-ink-200 text-2xl" />
            <span className="min-w-0">
              <span className="block text-lg font-extrabold tracking-tight truncate">{school.name}</span>
              {school.city && <span className="block text-xs font-semibold text-ink-600">{school.city}</span>}
            </span>
          </Link>
          <nav aria-label={t("nav")} className="flex gap-1 order-last w-full sm:order-none sm:w-auto overflow-x-auto">
            {nav.map(n => (
              <Link key={n.href} href={n.href} className="min-h-10 px-3 inline-flex items-center rounded-lg text-[15px] font-bold text-ink-900 hover:bg-ink-50">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            {main && <a href={`${main}/login`} className="btn-secondary min-h-10">{t("login")}</a>}
          </div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">{children}</main>
      <footer className="bg-white border-t border-ink-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-wrap justify-between gap-3 text-[13px] text-ink-600">
          <span>© {new Date().getFullYear()} {school.name}</span>
          {main && <a href={main} className="font-bold hover:text-ink-900">{t("poweredBy")}</a>}
        </div>
      </footer>
    </div>
  );
}
