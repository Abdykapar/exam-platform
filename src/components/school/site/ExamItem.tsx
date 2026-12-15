import { getTranslations } from "next-intl/server";
import { categoryName, examWindowState, type Exam } from "@/lib/api";
import { formatSchoolDateTime } from "@/lib/format";

/**
 * An exam card: category, title, description, when it opens or closes, and the facts.
 * "View exam" opens it on the main site, where students sign in and take it.
 * Exams have no price field, so the design's price pill is left out.
 */
export default async function ExamItem({ exam, href, locale }: { exam: Exam; href: string; locale: string }) {
  const [t, tl] = await Promise.all([getTranslations("card"), getTranslations("levels")]);
  const category = categoryName(exam.category);
  const state = examWindowState(exam);
  const when = state === "upcoming" && exam.startsAt ? t("opens", { date: formatSchoolDateTime(exam.startsAt, locale) })
    : state === "closed" ? t("closed")
    : exam.endsAt ? t("closes", { date: formatSchoolDateTime(exam.endsAt, locale) })
    : "";
  return (
    <div className="t-card t-exam">
      {category && <div className="t-pills"><span className="t-pill">{category}</span></div>}
      <h3 className="t-title">{exam.title}</h3>
      {exam.description && <p className="t-text">{exam.description}</p>}
      {when && <div className="t-meta">{when}</div>}
      <div className="t-facts">
        <span>{t("questions", { count: exam.questionCount })}</span>
        <span>{t("minutes", { count: exam.duration })}</span>
        <span>{tl(exam.difficulty)}</span>
      </div>
      <a className="t-btn t-btn-primary" href={href}>{t("view")}</a>
    </div>
  );
}
