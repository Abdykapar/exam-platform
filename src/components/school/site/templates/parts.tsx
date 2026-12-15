/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import type { School } from "@/lib/api";
import { MenuButton, MenuPanel, NavLinks } from "../SiteMenu";
import type { SiteInfo } from "./types";

const initials = (name: string) =>
  name.split(/\s+/).filter(w => /\p{L}/u.test(w[0] ?? "")).map(w => w[0]).join("").slice(0, 2).toUpperCase();

/** Logo (or the name's initials), name and city, linking home. */
export function Brand({ school }: { school: School }) {
  return (
    <Link href="/" className="t-brand">
      <span className="t-logo" aria-hidden="true">
        {school.logo ? <img src={school.logo.smallUrl} alt="" /> : initials(school.name)}
      </span>
      <span className="t-brandtext">
        <span className="t-name">{school.name}</span>
        {school.city && <span className="t-city">{school.city}</span>}
      </span>
    </Link>
  );
}

/** The desktop nav: hidden at phone width, where the Menu button takes over. */
export async function DesktopNav({ site, gap }: { site: SiteInfo; gap: number }) {
  const t = await getTranslations("school");
  return (
    <nav className="t-desk t-navd" aria-label={t("nav")} style={{ gap }}>
      <NavLinks items={site.nav} className="t-navl" />
    </nav>
  );
}

/** Language, Log in and (on phones) the Menu button. */
export async function HeaderActions({ site, gap }: { site: SiteInfo; gap: number }) {
  const t = await getTranslations("school");
  return (
    <div className="t-hact" style={{ gap }}>
      <LanguageSwitcher className="t-desk t-lang" />
      {site.mainOrigin && <a className="t-btn t-login t-desk" href={`${site.mainOrigin}/login`}>{t("login")}</a>}
      <MenuButton menuLabel={t("menu")} closeLabel={t("close")} />
    </div>
  );
}

/** The phone menu: every section, the language and Log in. */
export async function MobileNav({ site }: { site: SiteInfo }) {
  const t = await getTranslations("school");
  return (
    <MenuPanel label={t("nav")}>
      <NavLinks items={site.nav} className="t-mlink" />
      <LanguageSwitcher className="t-lang" />
      {site.mainOrigin && <a className="t-btn t-btn-primary" href={`${site.mainOrigin}/login`}>{t("login")}</a>}
    </MenuPanel>
  );
}

/** The footer's links to every section. */
export async function FooterNav({ site }: { site: SiteInfo }) {
  const t = await getTranslations("school");
  return (
    <nav aria-label={t("footerNav")}>
      {site.nav.map(n => <Link key={n.href} href={n.href}>{n.label}</Link>)}
    </nav>
  );
}

/** "© 2026 · Powered by Bilim", optionally with the school's name; "Powered by Bilim" links to the main site. */
export async function Copyright({ site, withName = false, className }: { site: SiteInfo; withName?: boolean; className?: string }) {
  const t = await getTranslations("school");
  const year = new Date().getFullYear();
  return (
    <span className={className}>
      © {year}{withName ? ` ${site.school.name}` : ""} ·{" "}
      {site.mainOrigin ? <a href={site.mainOrigin}>{t("poweredBy")}</a> : t("poweredBy")}
    </span>
  );
}

/** The hero's two buttons. */
export async function HeroButtons({ primary, secondary, gap }: { primary: string; secondary: string; gap: number }) {
  const t = await getTranslations("school");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap }}>
      <Link className={primary} href="/exams">{t("seeExams")}</Link>
      <Link className={secondary} href="/contact">{t("contactSchool")}</Link>
    </div>
  );
}
