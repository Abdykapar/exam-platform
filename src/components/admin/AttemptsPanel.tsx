"use client";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Flag, ShieldAlert, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type AttemptStatus, type InstructorAttempt, type Violation } from "@/lib/api";
import { formatDate, formatDuration } from "@/lib/format";
import { ErrorBanner, errMsg } from "./ui";

const STATUS_CLS: Record<AttemptStatus, string> = {
  in_progress: "bg-ink-100 text-ink-600",
  submitted: "bg-brand-100 text-brand-700",
  timed_out: "bg-amber-100 text-amber-700",
  auto_submitted: "bg-red-100 text-red-700",
};

const studentName = (a: InstructorAttempt, deleted: string) =>
  a.user ? `${a.user.firstName} ${a.user.lastName}`.trim() || a.user.email : deleted;

/** "0.4s", "12s", "02:05" */
function formatAway(ms: number) {
  if (ms < 10_000) return `${(ms / 1000).toFixed(1)}s`;
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
  return formatDuration(ms / 1000);
}

/** Every attempt at an exam, flagged by proctoring violations, with a per-attempt timeline. */
export default function AttemptsPanel({ examId }: { examId: string }) {
  const [attempts, setAttempts] = useState<InstructorAttempt[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const t = useTranslations("adminResults");

  useEffect(() => {
    api.instructor.exams.attempts(examId)
      .then(res => setAttempts(res.data.attempts))
      .catch(err => setError(errMsg(err, t("attemptsLoadFailed"))));
  }, [examId, t]);

  if (error) return <ErrorBanner message={error} />;
  if (!attempts) return <div className="h-40 bg-white rounded-2xl border border-ink-200 animate-pulse" />;
  if (!attempts.length) {
    return (
      <div className="bg-white rounded-2xl border border-ink-200 p-10 text-center text-sm text-ink-600">
        {t("noAttempts")}
      </div>
    );
  }

  const flagged = attempts.filter(a => a.violationCount > 0).length;

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-600">
        {t("attempts", { count: attempts.length })}
        {flagged > 0 && <> · <span className="text-red-600 font-semibold">{t("flagged", { count: flagged })}</span></>}
      </p>
      <div className="bg-white rounded-2xl border border-ink-200 divide-y divide-ink-100 overflow-hidden">
        {attempts.map(a => {
          const isOpen = open === a._id;
          const logged = a.loggedEvents ?? 0;
          return (
            <div key={a._id}>
              <button onClick={() => setOpen(isOpen ? null : a._id)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-ink-50 transition-colors">
                {isOpen ? <ChevronDown size={16} className="text-ink-400 shrink-0" /> : <ChevronRight size={16} className="text-ink-400 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-ink-900 truncate">{studentName(a, t("deletedUser"))}</div>
                  <div className="text-xs text-ink-400 truncate">{a.user?.isGuest ? t("guest") : a.user?.email} · {formatDate(a.startedAt)}</div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  {a.violationCount > 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                      <Flag size={11} /> {t("violations", { count: a.violationCount })}
                    </span>
                  ) : logged > 0 ? (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-ink-100 text-ink-600">{t("blocked", { count: logged })}</span>
                  ) : null}
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_CLS[a.status]}`}>{t(`status.${a.status}`)}</span>
                  {a.status !== "in_progress" && (
                    <span className={`text-sm font-bold w-12 text-right ${a.passed ? "text-brand-600" : "text-red-600"}`}>{a.score}%</span>
                  )}
                </div>
              </button>
              {isOpen && <Timeline attempt={a} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Timeline({ attempt }: { attempt: InstructorAttempt }) {
  const [violations, setViolations] = useState<Violation[] | null>(null);
  const [error, setError] = useState("");
  const t = useTranslations("adminResults");
  const tv = useTranslations("guard.type");

  useEffect(() => {
    api.instructor.attempts.violations(attempt._id)
      .then(res => setViolations(res.data.violations))
      .catch(err => setError(errMsg(err, t("timelineFailed"))));
  }, [attempt._id, t]);

  const started = new Date(attempt.startedAt).getTime();

  return (
    <div className="px-4 pb-4 pl-11 bg-ink-50/60">
      {error ? <ErrorBanner message={error} /> : !violations ? (
        <div className="h-16 rounded-xl bg-ink-100 animate-pulse" />
      ) : violations.length === 0 ? (
        <p className="flex items-center gap-2 py-3 text-sm text-brand-700">
          <ShieldCheck size={16} /> {t("noEvents")}
        </p>
      ) : (
        <ol className="relative border-l border-ink-200 ml-1.5 py-2 space-y-3">
          {violations.map(v => {
            const at = new Date(v.serverAt);
            return (
              <li key={v._id} className="ml-4">
                <span className={`absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full ${v.counted ? "bg-red-500" : "bg-ink-400"}`} />
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm">
                  <span className="font-mono text-xs text-ink-600">
                    {at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    <span className="text-ink-400"> (+{formatDuration((at.getTime() - started) / 1000)})</span>
                  </span>
                  <span className={`font-semibold ${v.counted ? "text-red-700" : "text-ink-900"}`}>
                    {v.counted && <ShieldAlert size={13} className="inline mr-1 -mt-0.5" />}
                    {tv.has(v.type) ? tv(v.type) : v.type}
                  </span>
                  {v.durationMs != null && <span className="text-xs text-ink-600">{t("away", { time: formatAway(v.durationMs) })}</span>}
                  {!v.counted && <span className="text-xs text-ink-400">{t("notCounted")}</span>}
                </div>
                {(v.ip || v.userAgent) && (
                  <div className="text-[11px] text-ink-400 truncate" title={v.userAgent}>
                    {v.ip}{v.ip && v.userAgent && " · "}{v.userAgent}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
