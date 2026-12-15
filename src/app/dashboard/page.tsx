"use client";
import EmailBanner from "@/components/site/EmailBanner";
import SchoolCard from "@/components/school/SchoolCard";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { api, type Attempt, type DashboardStats, type RecentAttempt } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import Sidebar from "@/components/dashboard/Sidebar";
import ExamCodeForm from "@/components/site/ExamCodeForm";
import { ErrorState, useFriendlyError } from "@/components/site/States";
import { formatDate, formatDuration } from "@/lib/format";

/*
 * TODO(backend): the design's page also has "Assigned to you" cards with due dates.
 * There are no assignment (group → exam) endpoints yet, so they are left out rather than shown empty.
 */

interface DashboardData {
  stats: DashboardStats;
  recentAttempts: RecentAttempt[];
  scoreHistory: number[];
  inProgress: Attempt[];
}

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const friendly = useFriendlyError();
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    Promise.all([api.dashboard.get(), api.attempts.list()])
      .then(([dash, attempts]) => {
        setError("");
        setData({
          ...dash.data,
          inProgress: attempts.data.attempts.filter(a => a.status === "in_progress" && new Date(a.expiresAt) > new Date()),
        });
      })
      .catch(err => setError(friendly(err)));
  }, [friendly]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/dashboard");
      return;
    }
    load();
  }, [authLoading, user, router, load]);

  if (!user) return null;

  const stats = data?.stats;
  const inProgress = data?.inProgress ?? [];

  return (
    <div className="min-h-screen bg-ink-50 flex flex-col lg:flex-row">
      <Sidebar user={user} onLogout={() => { logout(); router.push("/"); }} />

      <main className="flex-1 min-w-0 p-4 sm:p-8 flex flex-col gap-6">
        <EmailBanner inline />
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="mb-1 text-[28px] sm:text-[30px] font-extrabold tracking-tight">{t("hello", { name: user.firstName })}</h1>
            <p className="text-[15px] text-ink-600">{inProgress.length ? t("inProgressCount", { count: inProgress.length }) : t("overview")}</p>
          </div>
          <Link href="/exams" className="btn-primary">{t("findExam")}</Link>
        </div>

        <ExamCodeForm className="card rounded-[20px] p-5" />

        <SchoolCard />

        {error ? (
          <ErrorState message={error} onRetry={() => { setError(""); load(); }} />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
              {[
                [t("examsTaken"), stats ? `${stats.examsTaken}` : "–"],
                [t("avgScore"), stats ? `${stats.avgScore}%` : "–"],
                [t("passed"), stats ? `${stats.passed}` : "–"],
                [t("timeSpent"), stats ? t("hours", { count: stats.studyHours }) : "–"],
              ].map(([k, v]) => (
                <div key={k} className="stat"><div className="text-[13px] font-bold text-ink-600">{k}</div><div className="text-[26px] sm:text-[28px] font-extrabold">{v}</div></div>
              ))}
            </div>

            <div className="flex flex-wrap gap-6 items-start">
              <div className="flex-[999_1_440px] min-w-0 flex flex-col gap-6">
                {inProgress.map(a => (
                  <section key={a._id} className="bg-ink-900 text-white rounded-[20px] p-6 flex flex-wrap gap-5 items-center justify-between">
                    <div className="flex-[1_1_240px]">
                      <div className="text-[13px] font-bold text-brand-300 mb-1.5">
                        {t("inProgress", { time: new Date(a.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) })}
                      </div>
                      <div className="text-xl font-extrabold">{a.examEmoji} {a.examTitle}</div>
                    </div>
                    <Link href={`/exams/${a.exam}/take`}
                      className="inline-flex items-center min-h-12 px-[22px] rounded-xl bg-white text-ink-900 font-extrabold text-[15px] hover:bg-ink-50">
                      {t("continue")}
                    </Link>
                  </section>
                ))}

                <section id="results" className="card rounded-[20px] py-2 overflow-x-auto scroll-mt-6">
                  <div className="flex justify-between items-center px-5 py-3.5">
                    <h2 className="text-lg font-extrabold">{t("recent")}</h2>
                  </div>
                  {!data ? (
                    <div className="h-40 mx-5 mb-4 bg-ink-50 rounded-xl animate-pulse" />
                  ) : data.recentAttempts.length === 0 ? (
                    <p className="text-sm text-ink-600 px-5 pb-6">
                      {t("noExams")} <Link href="/exams" className="text-brand-600 font-bold hover:text-brand-700">{t("findOne")}</Link>
                    </p>
                  ) : (
                    <table className="w-full border-collapse text-sm min-w-[560px]">
                      <thead>
                        <tr className="text-left text-ink-600 text-xs">
                          {[t("colExam"), t("colDate"), t("colTime"), t("colScore"), t("colResult")].map(h => (
                            <th key={h} className="px-5 py-2.5 font-bold border-b border-ink-200">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentAttempts.map(e => (
                          <tr key={e._id} className="hover:bg-ink-50">
                            <td className="px-5 py-3.5 border-b border-ink-100 font-bold">
                              {e.exam
                                ? <Link href={`/exams/${e.exam}/results?attempt=${e._id}`} className="hover:text-brand-600">{e.emoji} {e.examTitle}</Link>
                                : <span>{e.emoji} {e.examTitle}</span>}
                              {e.category && <div className="text-xs font-semibold text-ink-600">{e.category}</div>}
                            </td>
                            <td className="px-5 py-3.5 border-b border-ink-100 text-ink-600 whitespace-nowrap">{formatDate(e.submittedAt)}</td>
                            <td className="px-5 py-3.5 border-b border-ink-100 text-ink-600">{formatDuration(e.timeTakenSeconds)}</td>
                            <td className="px-5 py-3.5 border-b border-ink-100 font-extrabold">{e.scoreHidden ? "—" : `${e.score}%`}</td>
                            <td className="px-5 py-3.5 border-b border-ink-100">
                              <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap ${
                                e.scoreHidden ? "bg-ink-100 text-ink-600" : e.passed ? "bg-brand-100 text-brand-700" : "bg-[#FDECE4] text-[#9A3412]"
                              }`}>
                                {e.scoreHidden ? t("submitted") : e.passed ? t("passed") : t("notPassed")}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              </div>

              <section className="flex-[1_1_280px] min-w-0 card rounded-[20px] p-5">
                <h2 className="mb-1 text-lg font-extrabold">{t("history")}</h2>
                <p className="mb-4 text-[13px] font-semibold text-ink-600">{t("historyLead", { count: data?.scoreHistory.length ?? 0 })}</p>
                {data && data.scoreHistory.length > 0 ? (
                  <div className="flex items-end gap-2 h-40">
                    {data.scoreHistory.map((score, i) => (
                      <div key={i} className="flex-1 h-full flex flex-col items-center justify-end gap-1">
                        <span className="text-[11px] font-bold text-ink-600">{score}%</span>
                        <div className={`w-full rounded-t-md ${score >= 50 ? "bg-brand-600" : "bg-[#C2410C]"}`} style={{ height: `${Math.max(score, 2)}%` }} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-600 py-8 text-center">{t("historyEmpty")}</p>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
