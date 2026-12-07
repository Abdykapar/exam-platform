"use client";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Download, Loader2, Minus, Search, X } from "lucide-react";
import { api, download, type Mark, type ResultRow, type ResultSort, type ResultsPage, type ResultsSummary } from "@/lib/api";
import { fileSafe, formatDuration } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, inputCls } from "./ui";

const PAGE_SIZE = 50;

const STATUS_LABEL: Record<ResultRow["status"], string> = {
  in_progress: "In progress",
  submitted: "Submitted",
  timed_out: "Timed out",
  auto_submitted: "Auto-submitted",
};

const MARK_CELL: Record<Exclude<Mark, null>, { cls: string; icon: React.ReactNode; title: string }> = {
  correct: { cls: "bg-emerald-50 text-emerald-600", icon: <Check size={14} />, title: "Correct" },
  wrong: { cls: "bg-red-50 text-red-500", icon: <X size={14} />, title: "Wrong" },
  blank: { cls: "bg-slate-50 text-slate-400", icon: <Minus size={14} />, title: "Not answered" },
};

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

  useEffect(() => {
    api.instructor.exams.resultsSummary(examId)
      .then(res => setSummary(res.data))
      .catch(err => setError(errMsg(err, "Failed to load results")));
  }, [examId]);

  // Wait for a pause in typing before searching
  useEffect(() => {
    const t = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // The page on screen stays until the next one arrives
  const key = `${examId}|${page}|${search}|${sort}`;
  const loading = loadedKey !== key;
  useEffect(() => {
    let stale = false;
    api.instructor.exams.results(examId, { page, limit: PAGE_SIZE, search, sort })
      .then(res => { if (!stale) setData(res.data); })
      .catch(err => { if (!stale) setError(errMsg(err, "Failed to load results")); })
      .finally(() => { if (!stale) setLoadedKey(`${examId}|${page}|${search}|${sort}`); });
    return () => { stale = true; };
  }, [examId, page, search, sort]);

  const exportXlsx = async () => {
    setExporting(true);
    setError("");
    try {
      await download(api.instructor.exams.resultsXlsxPath(examId), `${fileSafe(examTitle) || "exam"}-results.xlsx`);
    } catch (err) {
      setError(errMsg(err, "Export failed"));
    } finally {
      setExporting(false);
    }
  };

  if (!summary || !data) {
    return error ? <ErrorBanner message={error} /> : <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const { questions, pctCorrect, finished, passed, averageScore: avg, students } = summary;
  const { rows, total, page: current, pages } = data;

  if (!summary.attempts) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        No results yet. They appear here as students finish the exam.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ErrorBanner message={error} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Students", students],
          ["Finished attempts", finished],
          ["Average score", avg == null ? "–" : `${avg}%`],
          ["Passed", finished ? `${passed} / ${finished}` : "–"],
        ].map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-3">
            <div className="text-xl font-extrabold text-slate-800">{value}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputCls} pl-9`} placeholder="Search students" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <select className={`${inputCls} w-auto`} value={sort} onChange={e => { setSort(e.target.value as ResultSort); setPage(1); }}>
          <option value="recent">Most recent</option>
          <option value="name">By name</option>
          <option value="score">By score</option>
        </select>
        <button onClick={exportXlsx} disabled={exporting} className={btnPrimary}>
          {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Export to Excel
        </button>
      </div>

      <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto transition-opacity ${loading ? "opacity-60" : ""}`}>
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-500 text-left">
              <th className="sticky left-0 bg-slate-50 px-4 py-2.5 font-semibold">Student</th>
              <th className="px-3 py-2.5 font-semibold">Submitted</th>
              <th className="px-3 py-2.5 font-semibold">Time</th>
              <th className="px-3 py-2.5 font-semibold text-right">Score</th>
              {questions.map((q, i) => (
                <th key={q._id} title={q.text} className="px-1 py-2.5 font-semibold text-center w-9">Q{i + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!rows.length && (
              <tr><td colSpan={4 + questions.length} className="px-4 py-8 text-center text-slate-400">No students match your search.</td></tr>
            )}
            {rows.map(r => {
              const done = r.status !== "in_progress";
              return (
                <tr key={r.attemptId} className="hover:bg-slate-50/60">
                  <td className="sticky left-0 bg-white px-4 py-2">
                    <div className="font-semibold text-slate-800">
                      {r.student.name}
                      {r.attemptNumber > 1 && <span className="ml-1.5 text-xs font-medium text-slate-400">attempt {r.attemptNumber}</span>}
                    </div>
                    <div className="text-xs text-slate-400">{r.student.isGuest ? "Guest" : r.student.email}</div>
                  </td>
                  <td className="px-3 py-2 text-slate-600">
                    {done ? dateTime(r.submittedAt) : <span className="text-sky-600 font-semibold">In progress</span>}
                    {r.status === "timed_out" || r.status === "auto_submitted" ? (
                      <div className="text-xs text-amber-600">{STATUS_LABEL[r.status]}</div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{done ? formatDuration(r.timeTakenSeconds) : ""}</td>
                  <td className="px-3 py-2 text-right">
                    {done && (
                      <>
                        <span className={`font-bold ${r.passed ? "text-emerald-600" : "text-red-600"}`}>{r.score}%</span>
                        <div className="text-xs text-slate-400">{r.correctCount}/{r.totalQuestions}</div>
                      </>
                    )}
                  </td>
                  {questions.map((q, qi) => {
                    const m = r.marks[qi];
                    const cell = m ? MARK_CELL[m] : null;
                    return (
                      <td key={q._id} className="px-1 py-2 text-center" title={cell ? `Q${qi + 1}: ${cell.title}` : undefined}>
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
              <tr className="bg-slate-50 text-xs text-slate-500 border-t border-slate-200">
                <td className="sticky left-0 bg-slate-50 px-4 py-2 font-semibold" colSpan={4}>% answered correctly</td>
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
        <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
          <span>
            {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, total)} of {total}
          </span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(current - 1)} disabled={current === 1 || loading} className={btnSecondary} aria-label="Previous page">
              <ChevronLeft size={16} />
            </button>
            <span className="font-semibold text-slate-700">Page {current} of {pages}</span>
            <button onClick={() => setPage(current + 1)} disabled={current === pages || loading} className={btnSecondary} aria-label="Next page">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
      <p className="text-xs text-slate-400">Hover a question number to see the question. Answers are matched to questions even when the order was shuffled.</p>
    </div>
  );
}
