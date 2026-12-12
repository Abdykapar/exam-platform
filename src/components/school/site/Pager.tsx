import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight } from "lucide-react";

/** Newer/older links for a paged list. Page 1 is the newest. */
export default async function Pager({ page, pages, path }: { page: number; pages: number; path: string }) {
  if (pages <= 1) return null;
  const t = await getTranslations("school");
  const href = (p: number) => (p === 1 ? path : `${path}?page=${p}`);
  return (
    <nav aria-label={t("pageOf", { page, pages })} className="flex items-center justify-between gap-3">
      {page > 1
        ? <Link href={href(page - 1)} className="btn-secondary min-h-11"><ArrowLeft size={16} aria-hidden="true" /> {t("newer")}</Link>
        : <span />}
      <span className="text-sm font-semibold text-ink-600">{t("pageOf", { page, pages })}</span>
      {page < pages
        ? <Link href={href(page + 1)} className="btn-secondary min-h-11">{t("older")} <ArrowRight size={16} aria-hidden="true" /></Link>
        : <span />}
    </nav>
  );
}
