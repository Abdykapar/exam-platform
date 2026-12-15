"use client";
import { use, useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, AlertCircle, Flag, Check, Loader2 } from "lucide-react";
import { LogoMark } from "@/components/site/Brand";
import { api, ApiError, isResultView, type Answer, type ProctoringSettings, type TakingView } from "@/lib/api";
import ExamGuard from "@/components/exam/ExamGuard";
import { examPasswordKey } from "@/components/exam/JoinForm";
import { Backoff, clearLocal, nextRev, pruneLocal, restoreAnswers, useAnswerSync } from "@/components/exam/answerSync";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";
import { formatDuration, OPTION_LETTERS } from "@/lib/format";

const AUTO_SUBMIT_REDIRECT_MS = 2_500;

const isAnswered = (a?: Answer) => !!a && (a.selectedIndex != null || (a.selectedIndexes?.length ?? 0) > 0);

export default function TakeExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations("room");
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [view, setView] = useState<TakingView | null>(null);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  /** Per-question timing: seconds left on the current question. */
  const [questionLeft, setQuestionLeft] = useState<number | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  /** Public exam info, loaded first to know whether the exam is proctored. */
  const [meta, setMeta] = useState<{ title: string; proctoring: ProctoringSettings | null; maxAttempts: number } | null>(null);
  /** This attempt's number among the student's attempts at this exam. */
  const [attemptNo, setAttemptNo] = useState<number | null>(null);

  const started = useRef(false);
  const submitted = useRef(false);
  const dirty = useRef(false);
  const clockOffset = useRef(0); // server time − client time, in ms
  const answersRef = useRef(answers);
  const startPromise = useRef<Promise<void> | null>(null);
  const advancingRef = useRef(false);
  /** Automatic submit and Next (when time runs out) are retried with backoff, not every second. */
  const [submitBackoff] = useState(() => new Backoff());
  const [advanceBackoff] = useState(() => new Backoff());

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  /**
   * Shows the server's state. With per-question timing, the server also decides the current question.
   * When opening the attempt, answers this device kept but the server never got are put back (and saved).
   */
  const applyView = useCallback((v: TakingView, restore = false) => {
    clockOffset.current = new Date(v.serverNow).getTime() - Date.now();
    const shown = restore ? restoreAnswers(v.attempt._id, v.attempt) : { answers: v.attempt.answers, restored: false };
    if (shown.restored) dirty.current = true;
    setAnswers(Object.fromEntries(shown.answers.map(a => [a.questionIndex, a])));
    setView(v);
    if (v.attempt.perQuestionTiming) setCurrent(v.attempt.currentQuestion ?? 0);
  }, []);

  /** Creates or resumes the attempt; safe to call more than once. */
  const startAttempt = useCallback(() => {
    let password: string | undefined;
    try {
      password = sessionStorage.getItem(examPasswordKey(id)) ?? undefined;
    } catch {
      // Storage blocked; the server says if a password is needed
    }
    startPromise.current ??= api.exams.start(id, password)
      .then(res => {
        try {
          sessionStorage.removeItem(examPasswordKey(id));
        } catch {
          // ignore
        }
        pruneLocal();
        applyView(res.data, true);
      })
      .catch(err => {
        startPromise.current = null;
        throw err;
      });
    return startPromise.current;
  }, [id, applyView]);

  // Load the exam once the user is known. Unproctored exams start right away;
  // proctored ones wait for the student to click Start (fullscreen needs a click).
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      // Password-protected exams are joined from the exam page, without an account
      api.exams.get(id)
        .then(res => res.data.exam.requiresPassword)
        .catch(() => false)
        .then(byPassword => router.replace(byPassword ? `/exams/${id}` : `/login?next=${encodeURIComponent(`/exams/${id}/take`)}`));
      return;
    }
    if (started.current) return;
    started.current = true;
    api.exams.get(id)
      .then(res => {
        const p = res.data.exam.proctoring;
        setMeta({ title: res.data.exam.title, proctoring: p?.enabled ? p : null, maxAttempts: res.data.exam.maxAttempts });
        if (!p?.enabled) return startAttempt();
      })
      .catch(err => setError(err instanceof ApiError && err.status >= 400 && err.status < 500 ? err.message : t("startFailed")));
  }, [authLoading, user, id, router, startAttempt, t]);

  const attemptId = view?.attempt._id;

  // "Attempt x of y": count this student's attempts at the exam up to this one
  useEffect(() => {
    if (!attemptId || !view) return;
    const started = new Date(view.attempt.startedAt).getTime();
    api.attempts.list()
      .then(r => setAttemptNo(r.data.attempts.filter(a => a.exam === id && new Date(a.startedAt).getTime() <= started).length || 1))
      .catch(() => {});
  }, [attemptId, view, id]);
  // Once loaded, the attempt's snapshot decides: editing the exam mid-attempt changes nothing
  const proctoring = view ? (view.attempt.proctoring?.enabled ? view.attempt.proctoring : null) : meta?.proctoring;

  const submit = useCallback(async (timedOut = false) => {
    if (!attemptId || submitted.current) return;
    if (timedOut && submitBackoff.waiting) return; // the timer calls this every second
    submitted.current = true;
    setSubmitting(true);
    try {
      await api.attempts.submit(attemptId, { answers: Object.values(answers), timedOut, rev: nextRev() });
      clearLocal(attemptId);
      router.push(`/exams/${id}/results?attempt=${attemptId}`);
    } catch (err) {
      submitBackoff.fail();
      submitted.current = false;
      setSubmitting(false);
      setError(err instanceof ApiError && err.status >= 400 && err.status < 500 ? err.message : t("submitFailed"));
    }
  }, [attemptId, answers, id, router, t, submitBackoff]);

  /**
   * Per-question timing: locks in the current answer and moves on (Next, or the
   * question's time ran out). After the last question the server finishes the attempt.
   */
  const advance = useCallback(async (auto = false) => {
    if (!attemptId || advancingRef.current || submitted.current) return;
    if (auto && advanceBackoff.waiting) return; // the timer calls this every second
    advancingRef.current = true;
    setAdvancing(true);
    try {
      const res = await api.attempts.next(attemptId, current, Object.values(answersRef.current));
      dirty.current = false;
      advanceBackoff.reset();
      if (isResultView(res.data)) {
        submitted.current = true;
        clearLocal(attemptId);
        router.push(`/exams/${id}/results?attempt=${attemptId}`);
        return;
      }
      setError("");
      applyView(res.data);
    } catch (err) {
      advanceBackoff.fail();
      setError(err instanceof ApiError && err.status >= 400 && err.status < 500 ? err.message : t("nextFailed"));
    }
    advancingRef.current = false;
    setAdvancing(false);
  }, [attemptId, current, id, router, applyView, t, advanceBackoff]);

  // Timers, driven by the server's deadlines
  useEffect(() => {
    if (!view) return;
    const expiresAt = new Date(view.attempt.expiresAt).getTime();
    const deadline = view.attempt.questionDeadline ? new Date(view.attempt.questionDeadline).getTime() : null;
    const tick = () => {
      const now = Date.now() + clockOffset.current;
      const left = Math.max(0, Math.round((expiresAt - now) / 1000));
      setTimeLeft(left);
      if (deadline != null) {
        // ceil: show 0 only once the time is really up
        const qLeft = Math.max(0, Math.ceil((deadline - now) / 1000));
        setQuestionLeft(qLeft);
        if (qLeft === 0) advance(true); // retried with backoff if it fails
      } else if (left === 0) {
        submit(true);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [view, submit, advance]);

  // The server says the attempt is over (time ran out, or submitted in another tab)
  const onEnded = useCallback(() => {
    if (attemptId) router.push(`/exams/${id}/results?attempt=${attemptId}`);
  }, [attemptId, id, router]);

  /** flushSave also runs before each proctoring violation, so an auto-submit grades the latest answers. */
  const { saveState, flushSave } = useAnswerSync({ attemptId, answers, dirtyRef: dirty, submittedRef: submitted, onEnded });

  // The server already ended the attempt (proctoring limit): show the notice, then the results
  const onAutoSubmit = useCallback(() => {
    if (!attemptId || submitted.current) return;
    submitted.current = true;
    setAutoSubmitted(true);
    setSubmitting(true);
    setConfirming(false);
    // Idempotent: returns the auto-submitted result; only submits here if the server was unreachable
    api.attempts.submit(attemptId, { answers: Object.values(answersRef.current) })
      .then(() => clearLocal(attemptId))
      .catch(() => undefined)
      .finally(() => setTimeout(() => router.push(`/exams/${id}/results?attempt=${attemptId}`), AUTO_SUBMIT_REDIRECT_MS));
  }, [attemptId, id, router]);

  // Warn before leaving mid-exam
  useEffect(() => {
    if (!view) return;
    const warn = (e: BeforeUnloadEvent) => { if (!submitted.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [view]);

  const questions = view?.exam.questions ?? [];
  const q = questions[current];
  const timed = !!view?.attempt.perQuestionTiming;

  const update = useCallback((index: number, patch: Partial<Answer>) => {
    dirty.current = true;
    setAnswers(prev => ({ ...prev, [index]: { ...prev[index], ...patch, questionIndex: index } }));
  }, []);

  const select = useCallback((optIdx: number) => {
    if (!q) return;
    if (q.type === "multiple") {
      const sel = answers[current]?.selectedIndexes ?? [];
      update(current, { selectedIndexes: sel.includes(optIdx) ? sel.filter(i => i !== optIdx) : [...sel, optIdx] });
    } else {
      update(current, { selectedIndex: optIdx });
    }
  }, [q, answers, current, update]);

  const toggleFlag = useCallback(() => update(current, { isFlagged: !answers[current]?.isFlagged }), [answers, current, update]);

  // Keyboard: 1–6 select, ←/→ navigate, F flags
  useEffect(() => {
    if (!q || confirming) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) select(n - 1);
      else if (timed) return; // no free navigation with per-question timing
      else if (e.key === "ArrowRight") setCurrent(c => Math.min(questions.length - 1, c + 1));
      else if (e.key === "ArrowLeft") setCurrent(c => Math.max(0, c - 1));
      else if (e.key.toLowerCase() === "f") toggleFlag();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, questions.length, confirming, timed, select, toggleFlag]);

  if (error && !view) {
    return (
      <div className="min-h-screen bg-ink-50 flex items-center justify-center p-4">
        <div className="card rounded-[20px] max-w-md w-full p-8 text-center">
          <AlertCircle size={40} className="mx-auto text-red-500 mb-4" />
          <p className="font-extrabold text-lg mb-6">{error}</p>
          <Link href={`/exams/${id}`} className="btn-primary">{t("back")}</Link>
        </div>
      </div>
    );
  }

  const guard = (content: ReactNode) =>
    proctoring ? (
      <ExamGuard
        settings={proctoring}
        examTitle={view?.exam.title ?? meta?.title ?? ""}
        attemptId={attemptId ?? null}
        initialViolations={view?.attempt.violationCount ?? 0}
        onStart={startAttempt}
        onAutoSubmit={onAutoSubmit}
        beforeReport={flushSave}
        active={autoSubmitted || !submitting}
      >
        {content}
      </ExamGuard>
    ) : content;

  if (!view || !q || timeLeft === null) {
    return guard(
      <div className="min-h-screen bg-ink-50 flex items-center justify-center text-ink-600 font-semibold gap-2">
        <Loader2 size={18} className="animate-spin" /> {t("preparing")}
      </div>
    );
  }

  // Per-question timing shows the current question's countdown instead of the exam's
  const shown = timed ? (questionLeft ?? q.timeLimit) : timeLeft;
  const totalTime = timed ? q.timeLimit : view.exam.duration * 60;
  const [danger, warn, caution] = timed ? [5, 10, Math.max(15, totalTime / 4)] : [60, 300, 600];
  const timerCls = shown < danger ? "bg-red-600 animate-pulse" : shown < warn ? "bg-red-600" : shown < caution ? "bg-amber-600" : "bg-ink-900";
  const isLast = current === questions.length - 1;
  const answeredCount = questions.filter((_, i) => isAnswered(answers[i])).length;
  const unanswered = questions.map((_, i) => i).filter(i => !isAnswered(answers[i]));
  const flagged = questions.map((_, i) => i).filter(i => answers[i]?.isFlagged);
  const a = answers[current];
  const maxAttempts = meta?.maxAttempts ?? 0;
  const attemptLabel = attemptNo ? (maxAttempts ? t("attempt", { n: attemptNo, max: maxAttempts }) : t("attemptN", { n: attemptNo })) : "";
  const b = (c: ReactNode) => <strong className="text-ink-900">{c}</strong>;
  // Per-question timing: the bar shows the question's time; otherwise how much is answered
  const barPercent = timed ? Math.min(100, (shown / totalTime) * 100) : (answeredCount / questions.length) * 100;

  return guard(
    <div className="min-h-screen bg-ink-50 flex flex-col">
      {/* Exam bar */}
      <header className="bg-white border-b border-ink-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 min-h-[72px] py-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <LogoMark />
            <div className="min-w-0">
              <div className="text-base font-extrabold truncate">{view.exam.title}</div>
              <div className="text-[13px] font-semibold text-ink-600 flex items-center gap-1.5">
                {saveState === "saving" && <><Loader2 size={12} className="animate-spin" /> {t("saving")}</>}
                {saveState === "saved" && <><Check size={13} className="text-brand-600" /> {t("saved")}</>}
                {saveState === "error" && <span className="text-red-600">{t("notSaved")}</span>}
                {saveState === "local" && <span className="text-amber-700">{t("savedOnDevice")}</span>}
                {saveState === "idle" && <>{attemptLabel ? `${attemptLabel} · ` : ""}{t("info", { count: questions.length, pass: view.exam.passingScore })}</>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div role="timer" aria-label={timed ? t("timeLeftQuestion") : t("timeLeft")}
              className={`inline-flex items-center gap-2 min-h-11 px-4 rounded-xl text-white font-extrabold text-lg tabular-nums transition-colors ${timerCls}`}>
              <Clock size={18} /> {formatDuration(shown)}
            </div>
            {!timed && (
              <button onClick={() => setConfirming(true)} disabled={submitting} className="btn-primary">{t("submit")}</button>
            )}
          </div>
        </div>
        <div className="h-1 bg-ink-200">
          <div className={`h-full transition-all duration-1000 ${timed && shown < warn ? "bg-red-600" : "bg-brand-600"}`} style={{ width: `${barPercent}%` }} />
        </div>
      </header>

      {error && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-6">
          <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-semibold">{error}</div>
        </div>
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-wrap gap-6 items-start">
        <section aria-label="Question" className="flex-[999_1_560px] min-w-0 card rounded-[20px] p-6 sm:p-8">
          <div className="flex justify-between items-center gap-3 mb-[18px]">
            <div className="text-sm font-bold text-ink-600">
              {t("questionOf", { n: current + 1, total: questions.length })} · {q.type === "multiple" ? t("selectAll") : t("selectOne")} · {t("points", { count: q.points })}
            </div>
            {a?.isFlagged && <span className="text-xs font-extrabold text-[#9A3412] bg-[#FDECE4] px-2.5 py-1 rounded-full shrink-0">{t("flagged")}</span>}
          </div>
          <p className="mb-7 text-xl sm:text-2xl leading-[1.45] font-bold whitespace-pre-line">{q.text}</p>

          <div role={q.type === "multiple" ? "group" : "radiogroup"} aria-label={t("options")} className="flex flex-col gap-3">
            {q.options.map((opt, i) => {
              const selected = q.type === "multiple" ? !!a?.selectedIndexes?.includes(i) : a?.selectedIndex === i;
              return (
                <button key={i} type="button" onClick={() => select(i)}
                  role={q.type === "multiple" ? "checkbox" : "radio"} aria-checked={selected}
                  className={`w-full flex items-center gap-3.5 text-left min-h-[58px] px-4 py-3 rounded-[14px] border-[1.5px] text-base font-semibold transition-colors cursor-pointer ${
                    selected ? "border-brand-600 bg-brand-50" : "border-ink-300 bg-white hover:border-brand-300"
                  }`}>
                  <span className={`w-8 h-8 inline-flex items-center justify-center text-sm font-extrabold shrink-0 ${
                    q.type === "multiple" ? "rounded-lg" : "rounded-full"
                  } ${selected ? "bg-brand-600 text-white" : "border-[1.5px] border-ink-300"}`}>
                    {q.type === "multiple" && selected ? <Check size={16} /> : OPTION_LETTERS[i]}
                  </span>
                  <span className="whitespace-pre-line">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 mt-8 pt-6 border-t border-ink-100">
            {timed ? (
              <>
                <p className="text-[13px] font-semibold text-ink-600">{t("oneWayNote")}</p>
                <button onClick={() => advance()} disabled={advancing} className="btn-dark">
                  {advancing && <Loader2 size={16} className="animate-spin" />}
                  {isLast ? t("finishExam") : t("next")}
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setCurrent(c => Math.max(0, c - 1))} disabled={current === 0} className="btn-secondary">{t("prev")}</button>
                <div className="flex gap-3">
                  <button onClick={toggleFlag} title="Flag for review (F)"
                    className="inline-flex items-center justify-center gap-2 min-h-11 px-[18px] rounded-xl border border-[#F3C7B2] bg-[#FFF7F3] text-[#9A3412] font-bold text-sm hover:bg-[#FDECE4] cursor-pointer">
                    <Flag size={15} /> {a?.isFlagged ? t("unflag") : t("flag")}
                  </button>
                  {isLast
                    ? <button onClick={() => setConfirming(true)} className="btn-primary">{t("finish")}</button>
                    : <button onClick={() => setCurrent(c => Math.min(questions.length - 1, c + 1))} className="btn-dark">{t("next")}</button>}
                </div>
              </>
            )}
          </div>
          <p className="text-xs font-semibold text-ink-400 text-center mt-5 hidden sm:block">
            {t(timed ? "shortcuts" : "shortcutsNav", { n: q.options.length })}
          </p>
        </section>

        <aside aria-label={t("map")} className="flex-[1_1_280px] lg:max-w-[340px] card rounded-[20px] p-[22px] lg:sticky lg:top-28">
          <div className="flex justify-between items-baseline mb-4">
            <span className="text-base font-extrabold">{t("questions")}</span>
            <span className="text-[13px] font-bold text-ink-600">{t("answeredOf", { n: answeredCount, total: questions.length })}</span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {questions.map((_, i) => {
              const isCurrent = i === current;
              const state = isCurrent ? "current" : answers[i]?.isFlagged ? "flagged" : isAnswered(answers[i]) ? "answered" : "empty";
              return (
                <button key={i} onClick={() => setCurrent(i)} disabled={timed} aria-label={t("cell", { n: i + 1, state: t(`state${state[0].toUpperCase()}${state.slice(1)}` as "stateCurrent") })}
                  className={`aspect-square rounded-lg border text-xs font-extrabold transition-colors disabled:cursor-default cursor-pointer ${
                    isCurrent ? "bg-ink-900 border-ink-900 text-white" :
                    state === "flagged" ? "bg-[#FDECE4] border-[#F3A27F] text-[#9A3412]" :
                    state === "answered" ? "bg-brand-100 border-brand-300 text-brand-700" :
                    "bg-white border-ink-300 text-ink-900 hover:border-brand-600"
                  }`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 mt-[18px] text-[13px] font-semibold text-ink-600">
            {[
              ["bg-brand-100 border-brand-300", t("legendAnswered")],
              ["bg-[#FDECE4] border-[#F3A27F]", t("legendFlagged")],
              ["bg-white border-ink-300", t("legendEmpty")],
            ].map(([cls, label]) => (
              <span key={label} className="flex items-center gap-2"><span aria-hidden="true" className={`w-3.5 h-3.5 rounded border ${cls}`} />{label}</span>
            ))}
          </div>
          <div className="mt-5 text-[13px] leading-normal text-ink-600 bg-ink-50 rounded-xl p-3">
            {timed
              ? t.rich("oneWay", { b })
              : t.rich("savedNote", { b })}
          </div>
        </aside>
      </main>

      {/* Submit confirmation */}
      {confirming && (
        <div className="fixed inset-0 z-50 bg-ink-900/50 flex items-center justify-center p-4" onClick={() => !submitting && setConfirming(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="submit-title" className="bg-white rounded-[20px] shadow-2xl max-w-md w-full p-7" onClick={e => e.stopPropagation()}>
            <h2 id="submit-title" className="text-xl font-extrabold mb-2">{t("confirmTitle")}</h2>
            <p className="text-sm text-ink-600 mb-5">{t("confirmText")}</p>
            {[
              { list: unanswered, label: t("unanswered", { count: unanswered.length }), style: "bg-red-50 text-red-700 border-red-200" },
              { list: flagged, label: t("flaggedCount", { count: flagged.length }), style: "bg-[#FFF7F3] text-[#9A3412] border-[#F3C7B2]" },
            ].filter(g => g.list.length > 0).map(g => (
              <div key={g.label} className={`mb-3 p-3 rounded-xl border text-sm ${g.style}`}>
                <div className="font-bold mb-2">{g.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {g.list.map(i => (
                    <button key={i} onClick={() => { setCurrent(i); setConfirming(false); }}
                      className="w-8 h-8 rounded-lg bg-white border border-current text-xs font-bold hover:opacity-80 cursor-pointer">
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirming(false)} disabled={submitting} className="btn-secondary flex-1">{t("keepWorking")}</button>
              <button onClick={() => submit()} disabled={submitting} className="btn-primary flex-1">
                {submitting && <Loader2 size={16} className="animate-spin" />} {t("confirmSubmit")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
