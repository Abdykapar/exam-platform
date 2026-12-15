import { getTranslations } from "next-intl/server";
import type { School, SchoolSocials } from "@/lib/api";
import { socialLabel, socialUrl } from "../links";

/** Address, phone, email and links as cards; only what the school filled in. Null when there is none. */
export default async function ContactCards({ school }: { school: School }) {
  const t = await getTranslations("school");
  const cards: { label: string; value: string; href?: string }[] = [];
  if (school.address) cards.push({ label: t("address"), value: [school.address, school.city].filter(Boolean).join(", ") });
  if (school.phone) cards.push({ label: t("phone"), value: school.phone, href: `tel:${school.phone.replace(/[^\d+]/g, "")}` });
  if (school.email) cards.push({ label: t("email"), value: school.email, href: `mailto:${school.email}` });
  for (const kind of ["website", "instagram", "telegram", "facebook"] as (keyof SchoolSocials)[]) {
    const url = socialUrl(kind, school.socials?.[kind]);
    if (url) cards.push({ label: t(kind), value: socialLabel(url), href: url });
  }
  if (!cards.length) return null;
  return (
    <div className="t-contact">
      {cards.map(c => {
        const body = <><div className="t-label">{c.label}</div><div className="t-value">{c.value}</div></>;
        return c.href
          ? <a key={c.label} className="t-card t-ci" href={c.href} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{body}</a>
          : <div key={c.label} className="t-card t-ci">{body}</div>;
      })}
    </div>
  );
}

/** Whether ContactCards would show anything, so a page can leave out the section around it. */
export const hasContacts = (s: School) =>
  !!(s.address || s.phone || s.email) ||
  (Object.keys(s.socials ?? {}) as (keyof SchoolSocials)[]).some(k => socialUrl(k, s.socials[k]));
