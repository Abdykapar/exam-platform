"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, CircleCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import { MiniFooter, PageHead } from "@/components/site/Brand";
import { ErrorState, useFriendlyError } from "@/components/site/States";
import JoinForm from "@/components/exam/JoinForm";
import { api, ApiError, categoryName, examWindowState, type Attempt, type Exam } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDateTime } from "@/lib/format";

/*
 * TODO(backend): the design's detail page also has a "Languages" and a "Certificate" fact tile,
 * an exam-language select, topic rows with question counts and a sample question. Exams carry
 * only free-text tags (shown under "What's covered") and none of the other data yet.
 */
export default function ExamDetail({ id, initialExam }: { id: string; initialExam: Exam | null }) {
  const t = useTranslations("exam");
  const tl = useTranslations("levels");
  const tc = useTranslations("catalogue");
  const friendly = useFriendlyError();
  const { user } = useAuth();
  const [exam, setExam] = useState<Exam | null>(initialExam);
  const [error, setError] = useState(initialExam ? "" : "pending");
  const [notFound, setNotFound] = useState(false);
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);

  const load = useCallback(() => {
    api.exams.get(id)
      .then(res => { setExam(res.data.exam); setError(""); })
      .catch(err => {
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
        else setError(friendly(err, "errorExam"));
      });
  }, [id, friendly]);

  // The server couldn't load the exam: try again from the browser once
  useEffect(() => { if (!initialExam) load(); }, [initialExam, load]);

  useEffect(() => {
    if (!user || user.isGuest) return;
    api.attempts.list().then(r => setAttempts(r.data.attempts.filter(a => a.exam === id))).catch(() => {});
  }, [user, id]);

  if (notFound) {
    return (
      <Shell>
        <div className="max-w-xl w-full mx-auto py-24 px-4 text-center">
          <h1 className="text-[32px] font-extrabold tracking-tight mb-2">{t("notFoundTitle")}</h1>
          <p className="text-ink-600 mb-6">{t("notFoundText")}</p>
          <Link href="/exams" className="btn-primary">{t("browse")}</Link>
        </div>
      </Shell>
    );
  }

  if (!exam) {
    return (
      <Shell>
        <div className="max-w-3xl w-full mx-auto py-16 px-4">
          {error && error !== "pending"
            ? <ErrorState message={error} onRetry={() => { setError("pending"); load(); }} />
            : <div className="h-64 bg-ink-50 rounded-2xl animate-pulse" aria-label="Loading" />}
        </div>
      </Shell>
    );
  }

  const instructor = typeof exam.instructor === "object" ? exam.instructor : null;
  const category = categoryName(exam.category);
  const categorySlug = typeof exam.category === "object" ? exam.category.slug : "";
  const windowState = examWindowState(exam);
  const proctoring = exam.proctoring?.enabled ? exam.proctoring : null;
  const showScore = exam.showScore !== false;
  const inProgress = attempts?.find(a => a.status === "in_progress" && new Date(a.expiresAt) > new Date());
  const used = attempts?.length ?? 0;
  const outOfAttempts = !!exam.maxAttempts && !inProgress && used >= exam.maxAttempts;

  const facts: [string, string][] = [
    [t("facts.questions"), String(exam.questionCount)],
    [t("facts.duration"), t(exam.perQuestionTiming ? "facts.durationMax" : "facts.durationValue", { count: exam.duration })],
    [t("facts.passMark"), `${exam.passingScore}%`],
    [t("facts.attempts"), exam.maxAttempts ? String(exam.maxAttempts) : t("facts.unlimited")],
    [t("facts.level"), tl(exam.difficulty)],
    [t("facts.results"), showScore ? t("facts.instant") : t("facts.fromTeacher")],
  ];

  const rules = [
    exam.perQuestionTiming ? t("rule.perQuestion") : t("rule.timer"),
    proctoring && [
      proctoring.requireFullscreen ? t("rule.fullscreen") : "",
      proctoring.maxViolations ? t("rule.tabLimit", { count: proctoring.maxViolations }) : t("rule.tab"),
    ].filter(Boolean).join(" "),
    exam.maxAttempts ? t("rule.attempts", { count: exam.maxAttempts }) : t("rule.unlimited"),
    exam.poolSize && exam.poolSize > exam.questionCount ? t("rule.bank", { count: exam.poolSize }) : null,
    !exam.perQuestionTiming && t("rule.autosave"),
    exam.endsAt && t("rule.deadline", { date: formatDateTime(exam.endsAt) }),
  ].filter(Boolean) as string[];

  const b = (c: React.ReactNode) => <strong>{c}</strong>;

  return (
    <Shell>
      <PageHead crumbs={[
        { label: tc("home"), href: "/" },
        category ? { label: category, href: `/exams?category=${encodeURIComponent(categorySlug)}` } : { label: tc("title"), href: "/exams" },
        { label: exam.title },
      ]}>
        <div className="pt-2 pb-2">
          <div className="flex flex-wrap gap-2 mb-3.5">
            {category && <span className="tag">{exam.emoji ? `${exam.emoji} ` : ""}{category}</span>}
            <span className="text-xs font-bold text-ink-600 bg-white border border-ink-300 px-2.5 py-[3px] rounded-full">{tl(exam.difficulty)}</span>
          </div>
          <h1 className="mb-3 text-[30px] sm:text-[44px] leading-[1.1] font-extrabold tracking-tight max-w-[760px] break-words">{exam.title}</h1>
          {exam.description && <p className="text-[17px] sm:text-lg leading-relaxed text-ink-600 max-w-[720px]">{exam.description}</p>}
          {instructor && (
            <div className="flex items-center gap-2.5 mt-5 text-sm font-semibold text-ink-600">
              <span aria-hidden="true" className="w-7 h-7 rounded-full bg-ink-900 text-white inline-flex items-center justify-center text-xs font-extrabold shrink-0">
                {instructor.firstName[0]}{instructor.lastName[0]}
              </span>
              {t("setBy", { name: `${instructor.firstName} ${instructor.lastName}` })}{instructor.bio ? ` · ${instructor.bio}` : ""}
            </div>
          )}
        </div>
      </PageHead>

      <section className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 sm:pt-10 pb-[72px] flex flex-wrap gap-10 items-start">
          <div className="flex-[999_1_480px] min-w-0 flex flex-col gap-10">
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
              {facts.map(([k, v]) => (
                <div key={k} className="border border-ink-200 rounded-[14px] p-4">
                  <div className="text-[13px] font-bold text-ink-600 mb-1">{k}</div>
                  <div className="text-lg sm:text-xl font-extrabold">{v}</div>
                </div>
              ))}
            </div>

            {exam.tags.length > 0 && (
              <div>
                <h2 className="mb-4 text-2xl font-extrabold">{t("covered")}</h2>
                <div className="border border-ink-200 rounded-2xl overflow-hidden">
                  {exam.tags.map(tag => (
                    <div key={tag} className="flex items-center px-[18px] py-3.5 border-b border-ink-100 last:border-0 text-[15px] font-semibold">{tag}</div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="mb-4 text-2xl font-extrabold">{t("rules")}</h2>
              <ul className="flex flex-col gap-3 text-base leading-normal">
                {rules.map(r => (
                  <li key={r} className="flex gap-3"><CircleCheck size={20} className="text-brand-600 shrink-0 mt-0.5" aria-hidden="true" />{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="flex-[1_1_300px] lg:max-w-[380px] w-full border border-ink-200 rounded-[20px] p-6 shadow-[0_24px_48px_-28px_rgba(11,31,26,.3)] flex flex-col gap-[18px] lg:sticky lg:top-24">
            <div>
              <div className="text-[13px] font-bold text-ink-600">{t("price")}</div>
              <div className="text-[32px] font-extrabold tracking-tight">{t("free")}</div>
            </div>

            {windowState ? (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3">
                <CalendarClock size={18} className="shrink-0 mt-px" />
                <span>{windowState === "upcoming"
                  ? t.rich("opensOn", { date: formatDateTime(exam.startsAt), b })
                  : t.rich("closedOn", { date: formatDateTime(exam.endsAt), b })}</span>
              </div>
            ) : inProgress ? (
              <Link href={`/exams/${exam._id}/take`} className="btn-primary min-h-[54px] text-base">{t("continue")}</Link>
            ) : outOfAttempts ? (
              <div className="text-sm font-semibold rounded-xl px-4 py-3 bg-[#FDECE4] text-[#9A3412]">{t("noAttemptsLeft")}</div>
            ) : exam.requiresPassword ? (
              <JoinForm examId={exam._id} />
            ) : (
              <Link href={`/exams/${exam._id}/take`} className="btn-primary min-h-[54px] text-base">{t("start")}</Link>
            )}

            {!windowState && !outOfAttempts && (
              <div className="text-[13px] leading-normal text-ink-600 bg-ink-50 rounded-xl px-3.5 py-3">{t("note", { count: exam.duration })}</div>
            )}

            <div className="border-t border-ink-200 pt-4 flex flex-col gap-2.5 text-sm font-semibold">
              <Row k={t("opens")} v={exam.startsAt ? formatDateTime(exam.startsAt) : t("anyTime")} />
              {exam.endsAt && <Row k={t("closes")} v={formatDateTime(exam.endsAt)} />}
              <Row k={t("results")} v={showScore ? t("resultsInstant") : t("resultsTeacher")} />
              {attempts && (
                <Row k={t("yourAttempts")} v={exam.maxAttempts ? t("attemptsOf", { used, max: exam.maxAttempts }) : t("attemptsUsed", { used })} />
              )}
            </div>
          </aside>
        </div>
      </section>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 flex flex-col">{children}</main>
      <MiniFooter />
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-4"><span className="text-ink-600">{k}</span><span className="text-right">{v}</span></div>;
}
