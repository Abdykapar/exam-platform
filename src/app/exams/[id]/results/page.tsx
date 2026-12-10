"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleCheck, CircleX, RotateCcw, Flag, Send, EyeOff } from "lucide-react";
import Navbar from "@/components/Navbar";
import { MiniFooter } from "@/components/site/Brand";
import { ErrorState, useFriendlyError } from "@/components/site/States";
import { api, isResultView, type ResultView, type ReviewQuestion } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDateTime, formatDuration, OPTION_LETTERS } from "@/lib/format";

/*
 * TODO(backend): the design also has a "Get certificate" button (needs certificates, see /verify)
 * and "Score by topic" bars (needs a topic on each question and per-topic totals in the result).
 */

function chosen(q: ReviewQuestion) {
  const idx = q.type === "multiple" ? q.selectedIndexes : q.selectedIndex != null ? [q.selectedIndex] : [];
  return idx.map(i => `${OPTION_LETTERS[i]}. ${q.options[i]}`).join(", ");
}

function correct(q: ReviewQuestion) {
  const idx = q.type === "multiple" ? q.correctIndexes ?? [] : q.correctIndex != null ? [q.correctIndex] : [];
  return idx.map(i => `${OPTION_LETTERS[i]}. ${q.options[i]}`).join(", ");
}

type Tab = "all" | "wrong" | "skipped";

export default function ResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  const { id } = use(params);
  const { attempt: attemptParam } = use(searchParams);
  const t = useTranslations("results");
  const friendly = useFriendlyError();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [result, setResult] = useState<ResultView | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("all");

  /** Loads the result; all state changes happen after the requests resolve. */
  const load = useCallback(() => (async () => {
    let attemptId = attemptParam;
    if (!attemptId) {
      // No attempt in the URL: show the latest finished attempt for this exam
      const { data } = await api.attempts.list();
      attemptId = data.attempts.find(a => a.exam === id && a.status !== "in_progress")?._id;
      if (!attemptId) return { error: t("notFinished") };
    }
    const { data } = await api.attempts.get(attemptId);
    return isResultView(data) ? { data } : { inProgress: true };
  })().then(r => {
    if ("error" in r) setError(r.error as string);
    else if ("data" in r && r.data) setResult(r.data);
    else router.replace(`/exams/${id}/take`);
  }, err => setError(friendly(err))), [attemptParam, id, router, t, friendly]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(`/exams/${id}/results${attemptParam ? `?attempt=${attemptParam}` : ""}`)}`);
      return;
    }
    load();
  }, [authLoading, user, id, attemptParam, router, load]);

  if (error || !result) {
    return (
      <div className="min-h-screen flex flex-col bg-ink-50">
        <Navbar />
        <div className="flex-1 max-w-xl w-full mx-auto py-16 sm:py-24 px-4">
          {error ? (
            <>
              <ErrorState message={error} onRetry={() => { setError(""); load(); }} />
              <p className="text-center mt-4"><Link href={`/exams/${id}`} className="font-bold text-brand-600 hover:text-brand-700">{t("back")}</Link></p>
            </>
          ) : (
            <div className="h-64 bg-white rounded-3xl animate-pulse" />
          )}
        </div>
        <MiniFooter />
      </div>
    );
  }

  const { attempt, exam, review } = result;
  // Older servers send no visibility: everything was shown
  const visibility = result.visibility ?? { score: true, answers: true, answersFrom: null };
  const score = visibility.score ? attempt.score : undefined;
  const timeTaken = formatDuration(attempt.timeTakenSeconds);
  const statusNote = attempt.status === "timed_out" ? t("timedOut") : attempt.status === "auto_submitted" ? t("autoSubmitted") : "";
  const statusOf = (q: ReviewQuestion) => (!chosen(q) ? "skipped" : q.isCorrect ? "correct" : "wrong");
  const skipped = review.filter(q => !chosen(q)).length;
  const correctCount = attempt.correctCount ?? 0;
  const wrong = Math.max(0, attempt.totalQuestions - correctCount - skipped);
  const shown = visibility.answers && tab !== "all" ? review.filter(q => statusOf(q) === tab) : review;
  const b = (c: React.ReactNode) => <strong className="text-ink-900">{c}</strong>;

  return (
    <div className="min-h-screen flex flex-col bg-ink-50">
      <Navbar />

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-8 pb-[72px] flex flex-col gap-6">
        <nav aria-label="Breadcrumb" className="text-[13px] font-semibold text-ink-600">
          <Link href="/dashboard" className="hover:text-brand-600">{t("myExams")}</Link> / <span>{exam.title}</span>
        </nav>

        {/* Summary */}
        <section className="card rounded-3xl p-6 sm:p-8 flex flex-wrap gap-8 items-center">
          {score == null ? (
            <div className="w-40 h-40 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
              <Send size={48} aria-hidden="true" />
            </div>
          ) : (
            <div role="img" aria-label={t("scoreLabel", { score })}
              className="w-40 h-40 rounded-full flex items-center justify-center shrink-0"
              style={{ background: `conic-gradient(${attempt.passed ? "#0E7C66" : "#C2410C"} 0 ${score}%, #E4ECEA ${score}% 100%)` }}>
              <div className="w-[124px] h-[124px] rounded-full bg-white flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold tracking-[-0.03em] leading-none">{score}%</span>
                <span className="text-[13px] font-bold text-ink-600 mt-1">{t("ofTotal", { correct: correctCount, total: attempt.totalQuestions })}</span>
              </div>
            </div>
          )}
          <div className="flex-[1_1_300px] min-w-0">
            {score == null ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-700 bg-brand-100 px-3 py-1.5 rounded-full mb-3">
                <Send size={14} /> {t("submitted")}
              </span>
            ) : attempt.passed ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand-700 bg-brand-100 px-3 py-1.5 rounded-full mb-3">
                <CircleCheck size={15} /> {t("passed", { pass: exam.passingScore })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[#9A3412] bg-[#FDECE4] px-3 py-1.5 rounded-full mb-3">
                <CircleX size={15} /> {t("notPassed", { pass: exam.passingScore })}
              </span>
            )}
            <h1 className="mb-2 text-[28px] sm:text-[32px] leading-[1.15] font-extrabold tracking-tight">
              {score == null
                ? t("submittedTitle")
                : attempt.passed
                  ? user && !user.isGuest ? t("passedTitleName", { name: user.firstName }) : t("passedTitle")
                  : t("failedTitle")}
            </h1>
            <p className="text-base text-ink-600">{exam.emoji} {exam.title} · {t("submittedOn", { date: formatDateTime(attempt.submittedAt) })}</p>
            {score == null && <p className="text-base text-ink-600 mt-1">{t("teacherWillShare")}</p>}
            {statusNote && <p className="text-sm font-semibold text-amber-700 mt-2">{statusNote}</p>}
          </div>
          <div className="flex flex-col gap-2.5 flex-[1_1_220px] sm:flex-[0_1_260px]">
            {exam.retakeAllowed !== false && (
              <Link href={`/exams/${id}`} className="btn-primary min-h-12"><RotateCcw size={16} /> {t("retake")}</Link>
            )}
            <Link href="/dashboard" className="btn-secondary min-h-12">{t("backToMyExams")}</Link>
          </div>
        </section>

        {score != null && (
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {[[t("correct"), correctCount], [t("wrong"), wrong], [t("skipped"), skipped], [t("timeTaken"), timeTaken]].map(([k, v]) => (
              <div key={k} className="stat"><div className="text-[13px] font-bold text-ink-600">{k}</div><div className="text-[26px] font-extrabold">{v}</div></div>
            ))}
          </div>
        )}

        {/* Review */}
        <section className="card rounded-[20px] p-4 sm:p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-[18px]">
            <h2 className="text-xl font-extrabold">{visibility.answers ? t("review") : t("yourAnswersTitle")}</h2>
            {visibility.answers && (
              <div role="tablist" aria-label={t("filter")} className="flex gap-1 bg-ink-50 rounded-xl p-1">
                {([["all", review.length], ["wrong", wrong], ["skipped", skipped]] as [Tab, number][]).map(([k, n]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`min-h-10 px-3.5 rounded-[10px] text-sm font-bold cursor-pointer transition-colors ${tab === k ? "bg-white text-ink-900 shadow-[0_1px_2px_rgba(11,31,26,.1)]" : "text-ink-600 hover:text-ink-900"}`}>
                    {t(k === "all" ? "tabAll" : k === "wrong" ? "tabWrong" : "tabSkipped", { count: n })}
                  </button>
                ))}
              </div>
            )}
          </div>
          {!visibility.answers && (
            <p className="flex items-start gap-2 text-sm text-ink-600 bg-ink-50 rounded-xl px-4 py-3 mb-4">
              <EyeOff size={16} className="shrink-0 mt-0.5" />
              <span>{visibility.answersFrom ? t.rich("answersLater", { date: formatDateTime(visibility.answersFrom), b }) : t("answersHidden")}</span>
            </p>
          )}
          <div className="flex flex-col gap-3">
            {shown.length === 0 && <p className="text-sm text-ink-600 py-6 text-center">{t("nothingHere")}</p>}
            {shown.map(q => {
              const yours = chosen(q);
              const status = visibility.answers ? statusOf(q) : null;
              return (
                <div key={q.index} className="border border-ink-200 rounded-2xl p-4 sm:p-[18px]">
                  <div className="flex justify-between gap-3 text-[13px] font-bold text-ink-600 mb-2">
                    <span className="flex items-center gap-2">
                      {t("questionN", { n: q.index + 1 })}
                      {q.isFlagged && <Flag size={12} className="text-[#9A3412]" aria-label={t("flagged")} />}
                    </span>
                    {status && (
                      <span className={status === "correct" ? "text-brand-700" : status === "wrong" ? "text-[#9A3412]" : "text-ink-600"}>
                        {t(status)}
                      </span>
                    )}
                  </div>
                  <div className="text-base font-bold leading-normal mb-3 whitespace-pre-line break-words">{q.text}</div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`text-sm font-bold px-3 py-1.5 rounded-[10px] break-words ${
                      status === "correct" ? "bg-brand-100 text-brand-700" : status === "wrong" ? "bg-[#FDECE4] text-[#9A3412]" : "bg-ink-100 text-ink-600"
                    }`}>
                      {t("yourAnswer", { answer: yours || t("notAnswered") })}
                    </span>
                    {visibility.answers && !q.isCorrect && (
                      <span className="text-sm font-bold px-3 py-1.5 rounded-[10px] bg-brand-100 text-brand-700 break-words">{t("correctAnswer", { answer: correct(q) })}</span>
                    )}
                  </div>
                  {visibility.answers && q.explanation && (
                    <div className="mt-3 text-sm leading-relaxed text-ink-600 bg-[#F7FAF9] rounded-[10px] px-3.5 py-3">
                      <strong className="text-ink-900">{t("why")} </strong>{q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <MiniFooter />
    </div>
  );
}
