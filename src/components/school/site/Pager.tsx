import Link from "next/link";
import { getTranslations } from "next-intl/server";

/** Page numbers with Newer/Older links. Page 1 is the newest. */
export default async function Pager({ page, pages, path }: { page: number; pages: number; path: string }) {
  if (pages <= 1) return null;
  const t = await getTranslations("school");
  const href = (p: number) => (p === 1 ? path : `${path}?page=${p}`);
  // Every page when there are few; else the first, the last and two either side of this one
  const shown = Array.from({ length: pages }, (_, i) => i + 1)
    .filter(p => pages <= 7 || p === 1 || p === pages || Math.abs(p - page) <= 2);
  return (
    <nav className="t-pager" aria-label={t("pages")}>
      {page > 1 && <Link className="t-pg" href={href(page - 1)}><span aria-hidden="true">←</span>&nbsp;{t("newer")}</Link>}
      {shown.map((p, i) => (
        <span key={p} style={{ display: "contents" }}>
          {i > 0 && p - shown[i - 1] > 1 && <span className="t-pg is-gap" aria-hidden="true">…</span>}
          <Link className={p === page ? "t-pg is-on" : "t-pg"} href={href(p)} aria-current={p === page ? "page" : undefined}
            aria-label={t("pageOf", { page: p, pages })}>{p}</Link>
        </span>
      ))}
      {page < pages && <Link className="t-pg" href={href(page + 1)}>{t("older")}&nbsp;<span aria-hidden="true">→</span></Link>}
    </nav>
  );
}
