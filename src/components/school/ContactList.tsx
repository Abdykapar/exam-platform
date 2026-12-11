import { getTranslations } from "next-intl/server";
import { Globe, Mail, MapPin, Phone, Send } from "lucide-react";
import type { School, SchoolSocials } from "@/lib/api";
import { socialLabel, socialUrl } from "./links";

/** Address, phone, email and social links; only the ones the school filled in. */
export default async function ContactList({ school }: { school: School }) {
  const t = await getTranslations("school");
  const rows: { icon: typeof Mail; label: string; text: string; href?: string }[] = [];
  if (school.address || school.city) {
    rows.push({ icon: MapPin, label: t("address"), text: [school.address, school.city].filter(Boolean).join(", ") });
  }
  if (school.phone) rows.push({ icon: Phone, label: t("phone"), text: school.phone, href: `tel:${school.phone.replace(/[^\d+]/g, "")}` });
  if (school.email) rows.push({ icon: Mail, label: t("email"), text: school.email, href: `mailto:${school.email}` });
  const socials: [keyof SchoolSocials, typeof Mail][] = [["website", Globe], ["instagram", Globe], ["telegram", Send], ["facebook", Globe]];
  for (const [kind, icon] of socials) {
    const url = socialUrl(kind, school.socials?.[kind]);
    if (url) rows.push({ icon, label: t(kind), text: socialLabel(url), href: url });
  }

  if (!rows.length) return <p className="text-sm text-ink-600">{t("noContacts")}</p>;
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows.map(({ icon: Icon, label, text, href }) => (
        <div key={label} className="flex gap-3 items-start">
          <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-600" />
          <div className="min-w-0">
            <dt className="text-xs font-bold text-ink-600">{label}</dt>
            <dd className="text-[15px] font-semibold break-words">
              {href ? <a href={href} rel="noopener noreferrer" target={href.startsWith("http") ? "_blank" : undefined} className="hover:underline">{text}</a> : text}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
