"use client";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Download, Loader2, Minus, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, download, type Mark, type ResultRow, type ResultSort, type ResultsPage, type ResultsSummary } from "@/lib/api";
import { fileSafe, formatDuration } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, inputCls } from "./ui";

const PAGE_SIZE = 50;

/** title: key under adminResults.mark */
const MARK_CELL: Record<Exclude<Mark, null>, { cls: string; icon: React.ReactNode }> = {
  correct: { cls: "bg-brand-50 text-brand-600", icon: <Check size={14} /> },
  wrong: { cls: "bg-red-50 text-red-500", icon: <X size={14} /> },
  blank: { cls: "bg-ink-50 text-ink-400", icon: <Minus size={14} /> },
};

type RowStatus = ResultRow["status"];

const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

/** Every attempt with its score and a ✓/✗ per question, plus an Excel export. */
export default function ResultsPanel({ examId, examTitle }: { examId: string; examTitle: string }) {
  const [summary, setSummary] = useState<ResultsSummary | null>(null);
  const [data, setData] = useState<ResultsPage | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ResultSort>("recent");
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const t = useTranslations("adminResults");

  useEffect(() => {
    api.instructor.exams.resultsSummary(examId)
      .then(res => setSummary(res.data))
      .catch(err => setError(errMsg(err, t("loadFailed"))));
  }, [examId, t]);

  // Wait for a pause in typing before searching
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // The page on screen stays until the next one arrives
  const key = `${examId}|${page}|${search}|${sort}`;
  const loading = loadedKey !== key;
  useEffect(() => {
    let stale = false;
    api.instructor.exams.results(examId, { page, limit: PAGE_SIZE, search, sort })
      .then(res => { if (!stale) setData(res.data); })
      .catch(err => { if (!stale) setError(errMsg(err, t("loadFailed"))); })
      .finally(() => { if (!stale) setLoadedKey(`${examId}|${page}|${search}|${sort}`); });
    return () => { stale = true; };
  }, [examId, page, search, sort, t]);

  const exportXlsx = async () => {
    setExporting(true);
    setError("");
    try {
      await download(api.instructor.exams.resultsXlsxPath(examId), `${fileSafe(examTitle) || "exam"}-${t("fileSuffix")}.xlsx`);
    } catch (err) {
      setError(errMsg(err, t("exportFailed")));
    } finally {
      setExporting(false);
    }
  };

  if (!summary || !data) {
    return error ? <ErrorBanner message={error} /> : <div className="h-40 bg-white rounded-2xl border border-ink-200 animate-pulse" />;
  }

  const { questions, pctCorrect, finished, passed, averageScore: avg, students } = summary;
  const { rows, total, page: current, pages } = data;

  if (!summary.attempts) {
    return (
      <div className="bg-white rounded-2xl border border-ink-200 p-10 text-center text-sm text-ink-600">
        {t("none")}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ErrorBanner message={error} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          [t("students"), students],
          [t("finished"), finished],
          [t("average"), avg == null ? "–" : `${avg}%`],
          [t("passed"), finished ? `${passed} / ${finished}` : "–"],
        ].map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl border border-ink-200 p-3">
            <div className="text-xl font-extrabold text-ink-900">{value}</div>
            <div className="text-xs text-ink-600">{label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className={`${inputCls} pl-9`} placeholder={t("search")} value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <select className={`${inputCls} w-auto`} value={sort} onChange={e => { setSort(e.target.value as ResultSort); setPage(1); }}>
          <option value="recent">{t("sortRecent")}</option>
          <option value="name">{t("sortName")}</option>
          <option value="score">{t("sortScore")}</option>
        </select>
        <button onClick={exportXlsx} disabled={exporting} className={btnPrimary}>
          {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {t("export")}
        </button>
      </div>

      <div className={`bg-white rounded-2xl border border-ink-200 overflow-x-auto transition-opacity ${loading ? "opacity-60" : ""}`}>
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-ink-50 text-xs text-ink-600 text-left">
              <th className="sticky left-0 bg-ink-50 px-4 py-2.5 font-semibold">{t("colStudent")}</th>
              <th className="px-3 py-2.5 font-semibold">{t("colSubmitted")}</th>
              <th className="px-3 py-2.5 font-semibold">{t("colTime")}</th>
              <th className="px-3 py-2.5 font-semibold text-right">{t("colScore")}</th>
              {questions.map((q, i) => (
                <th key={q._id} title={q.text} className="px-1 py-2.5 font-semibold text-center w-9">{t("q", { n: i + 1 })}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {!rows.length && (
              <tr><td colSpan={4 + questions.length} className="px-4 py-8 text-center text-ink-400">{t("noMatch")}</td></tr>
            )}
            {rows.map(r => {
              const done = r.status !== "in_progress";
              return (
                <tr key={r.attemptId} className="hover:bg-ink-50/60">
                  <td className="sticky left-0 bg-white px-4 py-2">
                    <div className="font-semibold text-ink-900">
                      {r.student.name}
                      {r.attemptNumber > 1 && <span className="ml-1.5 text-xs font-medium text-ink-400">{t("attemptN", { n: r.attemptNumber })}</span>}
                    </div>
                    <div className="text-xs text-ink-400">{r.student.isGuest ? t("guest") : r.student.email}</div>
                  </td>
                  <td className="px-3 py-2 text-ink-600">
                    {done ? dateTime(r.submittedAt) : <span className="text-ink-600 font-semibold">{t("status.in_progress")}</span>}
                    {r.status === "timed_out" || r.status === "auto_submitted" ? (
                      <div className="text-xs text-amber-600">{t(`status.${r.status as RowStatus}`)}</div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-ink-600">{done ? formatDuration(r.timeTakenSeconds) : ""}</td>
                  <td className="px-3 py-2 text-right">
                    {done && (
                      <>
                        <span className={`font-bold ${r.passed ? "text-brand-600" : "text-red-600"}`}>{r.score}%</span>
                        <div className="text-xs text-ink-400">{r.correctCount}/{r.totalQuestions}</div>
                      </>
                    )}
                  </td>
                  {questions.map((q, qi) => {
                    const m = r.marks[qi];
                    const cell = m ? MARK_CELL[m] : null;
                    return (
                      <td key={q._id} className="px-1 py-2 text-center" title={m ? t("qMark", { n: qi + 1, mark: t(`mark.${m}`) }) : undefined}>
                        {cell && <span className={`inline-flex w-7 h-7 items-center justify-center rounded-md ${cell.cls}`}>{cell.icon}</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          {finished > 0 && (
            <tfoot>
              <tr className="bg-ink-50 text-xs text-ink-600 border-t border-ink-200">
                <td className="sticky left-0 bg-ink-50 px-4 py-2 font-semibold" colSpan={4}>{t("pctCorrect")}</td>
                {pctCorrect.map((p, qi) => (
                  <td key={qi} className={`px-1 py-2 text-center font-semibold ${p != null && p < 50 ? "text-red-600" : ""}`}>
                    {p == null ? "" : p}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between gap-2 text-sm text-ink-600">
          <span>
            {t("range", { from: (current - 1) * PAGE_SIZE + 1, to: Math.min(current * PAGE_SIZE, total), total })}
          </span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(current - 1)} disabled={current === 1 || loading} className={btnSecondary} aria-label={t("prev")}>
              <ChevronLeft size={16} />
            </button>
            <span className="font-semibold text-ink-900">{t("pageOf", { page: current, pages })}</span>
            <button onClick={() => setPage(current + 1)} disabled={current === pages || loading} className={btnSecondary} aria-label={t("next")}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
      <p className="text-xs text-ink-400">{t("hint")}</p>
    </div>
  );
}
