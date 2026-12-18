"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Check, ChevronLeft, Copy, ExternalLink, Eye, EyeOff, KeyRound, Loader2, Lock, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type InstructorExam } from "@/lib/api";
import ExamForm, { toExamInput } from "@/components/admin/ExamForm";
import QuestionsPanel from "@/components/admin/QuestionsPanel";
import AttemptsPanel from "@/components/admin/AttemptsPanel";
import ResultsPanel from "@/components/admin/ResultsPanel";
import { copyText } from "@/lib/clipboard";
import { formatExamCode } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, StatusBadge } from "@/components/admin/ui";

type Tab = "details" | "questions" | "results" | "attempts";
const TABS: Tab[] = ["details", "questions", "results", "attempts"];

export default function EditExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = use(params);
  const { tab: tabParam } = use(searchParams);
  const [tab, setTab] = useState<Tab>(TABS.find(x => x === tabParam) ?? "details");
  const [exam, setExam] = useState<InstructorExam | null>(null);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState<"" | "link" | "code">("");
  const [renewing, setRenewing] = useState(false);
  const t = useTranslations("adminExams");

  useEffect(() => {
    api.instructor.exams.get(id)
      .then(res => setExam(res.data.exam))
      .catch(err => setError(errMsg(err, t("examLoadFailed"))));
  }, [id, t]);

  if (!exam) {
    return error ? (
      <div className="space-y-4">
        <ErrorBanner message={error} />
        <Link href="/admin/exams" className="text-brand-600 font-semibold hover:underline">{t("backToExams")}</Link>
      </div>
    ) : (
      <div className="h-64 bg-white rounded-2xl border border-ink-200 animate-pulse" />
    );
  }

  const togglePublish = async () => {
    setPublishing(true);
    setError("");
    try {
      const res = exam.isPublished ? await api.exams.unpublish(exam._id) : await api.exams.publish(exam._id);
      setExam(res.data.exam);
    } catch (err) {
      setError(errMsg(err, t("statusFailed")));
    } finally {
      setPublishing(false);
    }
  };

  const noQuestions = exam.questions.length === 0;

  const copy = async (what: "link" | "code", text: string) => {
    if (await copyText(text)) {
      setCopied(what);
      setTimeout(() => setCopied(""), 2000);
    } else {
      window.prompt(what === "link" ? t("copyLinkPrompt") : t("copyCodePrompt"), text);
    }
  };

  const renewCode = async () => {
    if (!window.confirm(t("confirmNewCode"))) return;
    setRenewing(true);
    setError("");
    try {
      const res = await api.exams.newCode(exam._id);
      setExam({ ...exam, code: res.data.code });
    } catch (err) {
      setError(errMsg(err, t("newCodeFailed")));
    } finally {
      setRenewing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link href="/admin/exams" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-brand-600 mb-2">
          <ChevronLeft size={15} /> {t("allExams")}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-4xl">{exam.emoji}</span>
            <div className="min-w-0">
              <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900 truncate">{exam.title}</h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                <StatusBadge published={exam.isPublished} />
                {exam.isPublished && (
                  <Link href={`/exams/${exam._id}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-brand-600 font-semibold hover:underline">
                    {t("viewAsStudent")} <ExternalLink size={12} />
                  </Link>
                )}
                {exam.isPublished && (
                  <button onClick={() => copy("link", `${window.location.origin}/exams/${exam._id}`)} className="inline-flex items-center gap-1 text-xs text-brand-600 font-semibold hover:underline">
                    {copied === "link" ? <><Check size={12} /> {t("copied")}</> : <><Copy size={12} /> {t("copyLink")}</>}
                  </button>
                )}
                {exam.code && (
                  <span className="inline-flex items-center gap-1 text-xs text-ink-600"
                    title={exam.isPublished ? t("codeTitlePublished") : t("codeTitleDraft")}>
                    <KeyRound size={12} /> {t("code")} <code className="font-semibold text-ink-900 tracking-wide">{formatExamCode(exam.code)}</code>
                    <button onClick={() => copy("code", formatExamCode(exam.code!))} aria-label={t("copyCode")}
                      className="inline-flex items-center gap-0.5 text-brand-600 font-semibold hover:underline ml-0.5">
                      {copied === "code" ? <><Check size={12} /> {t("copied")}</> : <Copy size={12} />}
                    </button>
                    <button onClick={renewCode} disabled={renewing} aria-label={t("newCode")} title={t("newCode")}
                      className="inline-flex items-center text-brand-600 hover:text-brand-700 disabled:opacity-50 ml-0.5">
                      <RefreshCw size={12} className={renewing ? "animate-spin" : ""} />
                    </button>
                  </span>
                )}
                {exam.accessPassword && (
                  <span className="inline-flex items-center gap-1 text-xs text-ink-600" title={t("passwordTitle")}>
                    <Lock size={12} /> {t("password")} <code className="font-semibold text-ink-900">{exam.accessPassword}</code>
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button onClick={togglePublish} disabled={publishing || (!exam.isPublished && noQuestions)}
              className={exam.isPublished ? btnSecondary : btnPrimary}>
              {publishing ? <Loader2 size={16} className="animate-spin" /> : exam.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
              {exam.isPublished ? t("unpublish") : t("publish")}
            </button>
            {!exam.isPublished && noQuestions && <span className="text-xs text-ink-400">{t("addQuestionToPublish")}</span>}
          </div>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div className="flex gap-1 border-b border-ink-200">
        {([
          ["details", t("tabs.details")],
          ["questions", t("tabs.questions", { count: exam.questions.length })],
          ["results", t("tabs.results")],
          ["attempts", t("tabs.attempts")],
        ] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${tab === key ? "border-brand-600 text-brand-700" : "border-transparent text-ink-600 hover:text-ink-900"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "details" ? (
        <ExamForm
          initial={toExamInput(exam)}
          submitLabel={t("saveChanges")}
          onSubmit={async input => {
            const res = await api.exams.update(exam._id, input);
            setExam(res.data.exam);
          }}
        />
      ) : tab === "questions" ? (
        <QuestionsPanel exam={exam} onChange={setExam} />
      ) : tab === "results" ? (
        <ResultsPanel examId={exam._id} examTitle={exam.title} />
      ) : (
        <AttemptsPanel examId={exam._id} />
      )}
    </div>
  );
}
