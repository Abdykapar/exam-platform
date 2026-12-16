"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Check, ChevronLeft, Copy, Loader2, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, categoryName, type InstructorExam, type User } from "@/lib/api";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, StatusBadge } from "@/components/admin/ui";

/** A colleague's school exam, read-only, with a button to make an editable copy. */
export default function ViewSchoolExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations("schoolAdmin.exams");
  const tc = useTranslations("schoolAdmin.common");
  const [data, setData] = useState<{ exam: InstructorExam & { instructor: User | string }; canEdit: boolean } | null>(null);
  const [error, setError] = useState("");
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    api.instructor.exams.viewSchool(id).then(res => setData(res.data)).catch(err => setError(errMsg(err, t("viewLoadFailed"))));
  }, [id, t]);

  const duplicate = async () => {
    setCopying(true);
    setError("");
    try {
      const res = await api.exams.duplicate(id);
      router.push(`/admin/exams/${res.data.exam._id}`);
    } catch (err) {
      setError(errMsg(err, t("copyFailed")));
      setCopying(false);
    }
  };

  const back = (
    <Link href="/admin/school" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-brand-600">
      <ChevronLeft size={15} /> {t("back")}
    </Link>
  );

  if (!data) return <div className="space-y-4">{back}{error ? <ErrorBanner message={error} /> : <div className="h-64 bg-white rounded-2xl border border-ink-200 animate-pulse" />}</div>;

  const { exam, canEdit } = data;
  const author = typeof exam.instructor === "object" ? `${exam.instructor.firstName} ${exam.instructor.lastName}` : "";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        {back}
        <div className="flex flex-wrap items-start justify-between gap-4 mt-2">
          <div>
            <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">{exam.emoji} {exam.title}</h1>
            <p className="text-sm text-ink-600 mt-1">
              {[author && t("by", { name: author }), categoryName(exam.category), t("questions", { count: exam.questions.length }), t("minutes", { count: exam.duration })].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex gap-2 items-center">
            <StatusBadge published={exam.isPublished} />
            {canEdit && <Link href={`/admin/exams/${exam._id}`} className={btnSecondary}><Pencil size={15} /> {tc("edit")}</Link>}
            <button type="button" onClick={duplicate} disabled={copying} className={btnPrimary}>
              {copying ? <Loader2 size={15} className="animate-spin" /> : <Copy size={15} />} {t("makeCopy")}
            </button>
          </div>
        </div>
      </div>
      <ErrorBanner message={error} />
      {exam.description && <p className="text-sm text-ink-900 whitespace-pre-line">{exam.description}</p>}
      <ol className="space-y-3">
        {exam.questions.map((q, i) => {
          const correct = new Set(q.type === "multiple" ? q.correctIndexes ?? [] : [q.correctIndex]);
          return (
            <li key={q._id} className="bg-white rounded-2xl border border-ink-200 p-5">
              <p className="font-semibold text-ink-900 mb-3"><span className="text-ink-400 mr-2">{i + 1}.</span>{q.text}</p>
              <ul className="space-y-1.5">
                {q.options.map((o, j) => (
                  <li key={j} className={`flex items-start gap-2 text-sm px-3 py-2 rounded-lg ${correct.has(j) ? "bg-brand-50 text-brand-700 font-semibold" : "text-ink-900"}`}>
                    {correct.has(j) ? <Check size={15} className="mt-0.5 shrink-0" /> : <span className="w-[15px] shrink-0" />}{o}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className="text-xs text-ink-600 mt-3">{q.explanation}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
