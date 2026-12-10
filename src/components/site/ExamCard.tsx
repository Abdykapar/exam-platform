"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BarChart3, Clock, ListChecks } from "lucide-react";
import { categoryName, examWindowState, type Exam } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

// TODO(backend): the design's meta row also shows the exam language ("KG · RU") and the
// top-right shows a price. Exams have neither field yet, so every exam shows "Free" and no language.
export function ExamCard({ exam }: { exam: Exam }) {
  const t = useTranslations("card");
  const tl = useTranslations("levels");
  const windowState = examWindowState(exam);
  const cat = categoryName(exam.category);
  return (
    <div className="card card-hover p-5 flex flex-col gap-3.5">
      <div className="flex justify-between items-center gap-2">
        <span className="tag truncate">{exam.emoji ? `${exam.emoji} ` : ""}{cat || t("exam")}</span>
        <span className="text-[13px] font-bold shrink-0">{t("free")}</span>
      </div>
      <div>
        <h3 className="text-lg font-extrabold leading-snug mb-1.5">{exam.title}</h3>
        {exam.description && <p className="text-sm text-ink-600 leading-relaxed line-clamp-2">{exam.description}</p>}
      </div>
      {windowState === "upcoming" && <p className="text-xs font-bold text-amber-700">{t("opens", { date: formatDateTime(exam.startsAt) })}</p>}
      {windowState === "closed" && <p className="text-xs font-bold text-ink-600">{t("closed")}</p>}
      {!windowState && exam.endsAt && <p className="text-xs font-bold text-ink-600">{t("closes", { date: formatDateTime(exam.endsAt) })}</p>}
      <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-[13px] font-semibold text-ink-600">
        <span className="inline-flex items-center gap-1.5"><ListChecks size={14} aria-hidden="true" />{t("questions", { count: exam.questionCount })}</span>
        <span className="inline-flex items-center gap-1.5"><Clock size={14} aria-hidden="true" />{t("minutes", { count: exam.duration })}</span>
        <span className="inline-flex items-center gap-1.5"><BarChart3 size={14} aria-hidden="true" />{tl(exam.difficulty)}</span>
      </div>
      <Link href={`/exams/${exam._id}`} className="btn-primary w-full mt-auto">{t("view")}</Link>
    </div>
  );
}

export function ExamCardSkeleton() {
  return <div className="card h-64 animate-pulse bg-ink-50" aria-hidden="true" />;
}
