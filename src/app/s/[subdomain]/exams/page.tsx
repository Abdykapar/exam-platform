import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getPublicSchool, mainOrigin } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";
import ExamItem from "@/components/school/site/ExamItem";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("exams") };
}

export default async function SchoolExams({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [r, T] = await Promise.all([getPublicSchool(subdomain), siteTemplate(subdomain)]);
  if (!r.ok) return null;
  const [t, locale, main] = await Promise.all([getTranslations("school"), getLocale(), mainOrigin()]);
  const { exams } = r.data;
  return (
    <>
      <T.PageHeader title={t("exams")} lead={t("examsLead")} />
      {exams.length > 0 && (
        <section className="t-sec t-wrap t-first">
          <div className="t-grid">
            {exams.map(e => <ExamItem key={e._id} exam={e} href={`${main}/exams/${e._id}`} locale={locale} />)}
          </div>
        </section>
      )}
    </>
  );
}
