import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/** The Bilim "b" mark plus wordmark. `inverse` is for dark/teal backgrounds. */
export function Logo({ inverse = false, size = "md" }: { inverse?: boolean; size?: "sm" | "md" }) {
  const box = size === "sm" ? "w-7 h-7 rounded-lg text-base" : "w-[34px] h-[34px] rounded-[10px] text-lg";
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${inverse ? "text-white" : "text-ink-900"}`}>
      <span aria-hidden="true"
        className={`${box} inline-flex items-center justify-center font-extrabold ${inverse ? "bg-white text-brand-600" : "bg-brand-600 text-white"}`}>
        b
      </span>
      <span className={`font-extrabold tracking-tight ${size === "sm" ? "text-lg" : "text-[21px]"}`}>Bilim</span>
    </Link>
  );
}

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true"
      className={`w-[34px] h-[34px] rounded-[10px] bg-brand-600 text-white inline-flex items-center justify-center font-extrabold text-lg shrink-0 ${className}`}>
      b
    </span>
  );
}

/** Slim dark footer used on inner pages. */
export function MiniFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="print:hidden bg-ink-900 text-[#B5C7C2] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-wrap gap-4 justify-between text-[13px]">
        <span>{t("copyright", { year: new Date().getFullYear() })}</span>
        <span className="flex gap-4">
          <Link href="/privacy" className="hover:text-white">{t("privacy")}</Link>
          <Link href="/terms" className="hover:text-white">{t("terms")}</Link>
        </span>
      </div>
    </footer>
  );
}

/** Full footer used on the home page. */
export function SiteFooter() {
  const t = useTranslations("footer");
  const col = (title: string, links: [string, string][]) => (
    <div>
      <div className="text-white font-bold text-sm mb-3.5">{title}</div>
      <div className="flex flex-col gap-2.5">
        {links.map(([label, href]) => <Link key={href} href={href} className="text-sm text-[#B5C7C2] hover:text-white">{label}</Link>)}
      </div>
    </div>
  );
  return (
    <footer className="bg-ink-900 text-[#B5C7C2] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-14 pb-8 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8">
        <div>
          <div className="mb-3.5"><Logo inverse size="sm" /></div>
          <p className="text-sm leading-relaxed">{t("tagline")}</p>
        </div>
        {col(t("students"), [[t("catalogue"), "/exams"], [t("myExams"), "/dashboard"], [t("verify"), "/verify"]])}
        {col(t("teachers"), [[t("create"), "/admin/exams/new"], [t("paper"), "/admin/offline"], [t("schools"), "/#teachers"]])}
        {col(t("company"), [[t("how"), "/#how"], [t("privacy"), "/privacy"], [t("terms"), "/terms"], [t("contact"), "/contact"]])}
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-5 pb-8 border-t border-ink-800 text-[13px] flex flex-wrap justify-between gap-3">
        <span>{t("copyright", { year: new Date().getFullYear() })}</span>
        <span>{t("languages")}</span>
      </div>
    </footer>
  );
}

/** Light page header band with breadcrumb, used by catalogue/detail pages. */
export function PageHead({ crumbs, children }: { crumbs?: { label: string; href?: string }[]; children: ReactNode }) {
  return (
    <section className="bg-ink-50 border-b border-ink-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 pb-7">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="text-[13px] font-semibold text-ink-600 mb-3">
            {crumbs.map((c, i) => (
              <span key={i}>
                {i > 0 && " / "}
                {c.href ? <Link href={c.href} className="hover:text-brand-600">{c.label}</Link> : <span>{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        {children}
      </div>
    </section>
  );
}
