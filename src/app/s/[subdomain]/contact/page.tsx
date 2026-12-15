import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPublicSchool } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";
import ContactCards, { hasContacts } from "@/components/school/site/ContactCards";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("contact") };
}

export default async function SchoolContact({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [r, T] = await Promise.all([getPublicSchool(subdomain), siteTemplate(subdomain)]);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const { school } = r.data;
  return (
    <>
      <T.PageHeader title={t("contactTitle")} lead={t("contactLead")} />
      {hasContacts(school) && (
        <section className="t-sec t-wrap t-first">
          <ContactCards school={school} />
          {school.email && (
            <div className="t-actions"><a className="t-btn t-btn-primary" href={`mailto:${school.email}`}>{t("writeEmail")}</a></div>
          )}
        </section>
      )}
    </>
  );
}
