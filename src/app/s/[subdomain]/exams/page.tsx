import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPublicSchool, mainOrigin } from "@/lib/server-api";
import { ExamCard } from "@/components/site/ExamCard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("exams") };
}

export default async function SchoolExams({ params }: { params: Promise<{ subdomain: string }> }) {
  const r = await getPublicSchool((await params).subdomain);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const main = await mainOrigin();
  const { exams } = r.data;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight">{t("exams")}</h1>
        <p className="text-sm text-ink-600 mt-1">{t("examsLead")}</p>
      </div>
      {exams.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map(e => <ExamCard key={e._id} exam={e} href={`${main}/exams/${e._id}`} />)}
        </div>
      ) : (
        <p className="card p-6 text-sm text-ink-600">{t("noExams")}</p>
      )}
    </section>
  );
}
