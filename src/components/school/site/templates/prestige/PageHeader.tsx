import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { PageHeaderProps } from "../types";

/** Navy band with a "Home · Page" trail above the title. */
export default async function PageHeader({ title, lead }: PageHeaderProps) {
  const t = await getTranslations("school");
  return (
    <section className="t-navy">
      <div className="t-wrap t-phead">
        <div className="t-eyebrow" style={{ color: "var(--accent)" }}>
          <Link href="/" style={{ textDecoration: "none", color: "var(--accent)" }}>{t("home")}</Link> · {title}
        </div>
        <h1 className="t-h1">{title}</h1>
        {lead && <p style={{ margin: 0, fontSize: 19, color: "#C9CFDD" }}>{lead}</p>}
      </div>
    </section>
  );
}
