"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Download, Loader2, Minus, Search, X } from "lucide-react";
import { api, download, type ExamResults, type Mark, type ResultRow } from "@/lib/api";
import { fileSafe, formatDuration } from "@/lib/format";
import { btnPrimary, ErrorBanner, errMsg, inputCls } from "./ui";

type Sort = "recent" | "name" | "score";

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
  const [results, setResults] = useState<ExamResults | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api.instructor.exams.results(examId)
      .then(res => setResults(res.data))
      .catch(err => setError(errMsg(err, "Failed to load results")));
  }, [examId]);

  const rows = useMemo(() => {
    if (!results) return [];
    const q = query.trim().toLowerCase();
    const list = results.rows.filter(r => !q || r.student.name.toLowerCase().includes(q) || r.student.email.toLowerCase().includes(q));
    const byRecent = (a: ResultRow, b: ResultRow) => b.startedAt.localeCompare(a.startedAt);
    return [...list].sort(
      sort === "name" ? (a, b) => a.student.name.localeCompare(b.student.name) || a.attemptNumber - b.attemptNumber
        : sort === "score" ? (a, b) => b.score - a.score || byRecent(a, b)
          : byRecent,
    );
  }, [results, query, sort]);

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

  if (!results) {
    return error ? <ErrorBanner message={error} /> : <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const { questions } = results;
  const finished = results.rows.filter(r => r.status !== "in_progress");
  const avg = finished.length ? Math.round(finished.reduce((s, r) => s + r.score, 0) / finished.length) : null;
  const passed = finished.filter(r => r.passed).length;
  const students = new Set(results.rows.map(r => `${r.student.name}|${r.student.email}`)).size;
  const pctCorrect = questions.map((_, qi) => {
    const marked = finished.filter(r => r.marks[qi] != null);
    return marked.length ? Math.round((marked.filter(r => r.marks[qi] === "correct").length / marked.length) * 100) : null;
  });

  if (!results.rows.length) {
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
          ["Finished attempts", finished.length],
          ["Average score", avg == null ? "–" : `${avg}%`],
          ["Passed", finished.length ? `${passed} / ${finished.length}` : "–"],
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
        <select className={`${inputCls} w-auto`} value={sort} onChange={e => setSort(e.target.value as Sort)}>
          <option value="recent">Most recent</option>
          <option value="name">By name</option>
          <option value="score">By score</option>
        </select>
        <button onClick={exportXlsx} disabled={exporting} className={btnPrimary}>
          {exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Export to Excel
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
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
          {finished.length > 0 && (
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
      <p className="text-xs text-slate-400">Hover a question number to see the question. Answers are matched to questions even when the order was shuffled.</p>
    </div>
  );
}
