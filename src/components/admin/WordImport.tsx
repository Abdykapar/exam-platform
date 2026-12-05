"use client";
import { useRef, useState } from "react";
import { AlertTriangle, Check, FileUp, Loader2, XCircle } from "lucide-react";
import { api, type DocxImport, type InstructorExam, type QuestionInput } from "@/lib/api";
import { OPTION_LETTERS } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg } from "./ui";

const EXAMPLE = `1. What is 2 + 2?
A) 3
B) 4
C) 5
Answer: B

2. Pick the even numbers
A) 1
B) 2
C) 4
Answer: B, C
Explanation: 2 and 4 divide by 2 (optional)`;

/** The server's bulk endpoint takes at most 200 questions per call. */
const BULK_LIMIT = 200;

const correctSet = (q: QuestionInput) => new Set(q.type === "multiple" ? q.correctIndexes ?? [] : [q.correctIndex]);

/** Upload a .docx, preview what was understood, then add the questions to the exam. */
export default function WordImport({
  exam,
  onImported,
  onCancel,
}: {
  exam: InstructorExam;
  onImported: (exam: InstructorExam) => void;
  onCancel: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<DocxImport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setParsed(null);
    setFileName(file.name);
    if (!file.name.toLowerCase().endsWith(".docx")) {
      setError("Choose a .docx file. Older .doc files: open them in Word and use File → Save As → Word Document (.docx).");
      return;
    }
    setBusy(true);
    try {
      setParsed((await api.questions.parseDocx(exam._id, file)).data);
    } catch (err) {
      setError(errMsg(err, "Could not read the file"));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = ""; // allow picking the same file again after fixing it
    }
  };

  const runImport = async () => {
    if (!parsed?.questions.length) return;
    setBusy(true);
    setError("");
    try {
      let latest = exam;
      for (let i = 0; i < parsed.questions.length; i += BULK_LIMIT) {
        latest = (await api.questions.bulk(exam._id, parsed.questions.slice(i, i + BULK_LIMIT))).data.exam;
      }
      onImported(latest);
    } catch (err) {
      setError(errMsg(err, "Import failed"));
    } finally {
      setBusy(false);
    }
  };

  const count = parsed?.questions.length ?? 0;

  return (
    <div className="bg-white rounded-2xl border-2 border-indigo-200 shadow-sm p-5 space-y-4">
      <div>
        <h3 className="font-bold text-slate-800">Import questions from Word</h3>
        <p className="text-xs text-slate-500 mt-1">
          Number each question, letter its options A) B) C)…, and end it with an <code>Answer:</code> line.
          Word&apos;s automatic numbering works too. Images aren&apos;t imported.
        </p>
      </div>

      {!parsed && (
        <pre className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-600 whitespace-pre-wrap">{EXAMPLE}</pre>
      )}

      <ErrorBanner message={error} />

      <input ref={fileRef} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden" onChange={e => pick(e.target.files?.[0])} />

      {parsed && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-700">
            {fileName}: <span className="text-emerald-700">{count} question{count === 1 ? "" : "s"} ready</span>
            {parsed.errors.length > 0 && <span className="text-red-600"> · {parsed.errors.length} with problems (will be skipped)</span>}
          </p>

          {(parsed.errors.length > 0 || parsed.warnings.length > 0) && (
            <ul className="text-xs space-y-1 max-h-40 overflow-y-auto">
              {parsed.errors.map((e, i) => (
                <li key={`e${i}`} className="flex gap-1.5 text-red-700">
                  <XCircle size={13} className="shrink-0 mt-px" /> {e.question ? `Question ${e.question}: ` : ""}{e.message}
                </li>
              ))}
              {parsed.warnings.map((w, i) => (
                <li key={`w${i}`} className="flex gap-1.5 text-amber-700">
                  <AlertTriangle size={13} className="shrink-0 mt-px" /> {w.question ? `Question ${w.question}: ` : ""}{w.message}
                </li>
              ))}
            </ul>
          )}

          {count > 0 && (
            <ol className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {parsed.questions.map((q, i) => {
                const right = correctSet(q);
                return (
                  <li key={i} className="border border-slate-200 rounded-xl p-3">
                    <p className="text-sm font-semibold text-slate-800 whitespace-pre-line">
                      {i + 1}. {q.text}
                      {q.type === "multiple" && <span className="ml-2 text-xs font-normal text-slate-400">multiple answers</span>}
                    </p>
                    <ul className="mt-1.5 grid sm:grid-cols-2 gap-1">
                      {q.options.map((o, oi) => (
                        <li key={oi} className={`flex items-center gap-2 text-xs px-2 py-1 rounded-md ${right.has(oi) ? "bg-emerald-50 text-emerald-800 font-medium" : "text-slate-600"}`}>
                          <span className="font-bold w-3">{OPTION_LETTERS[oi]}</span>
                          <span className="flex-1 min-w-0 truncate">{o}</span>
                          {right.has(oi) && <Check size={12} className="text-emerald-600 shrink-0" />}
                        </li>
                      ))}
                    </ul>
                    {q.explanation && <p className="mt-1.5 text-xs text-slate-500">💡 {q.explanation}</p>}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {parsed && count > 0 && (
          <button onClick={runImport} disabled={busy} className={btnPrimary}>
            {busy && <Loader2 size={16} className="animate-spin" />} Add {count} question{count === 1 ? "" : "s"}
          </button>
        )}
        <button onClick={() => fileRef.current?.click()} disabled={busy} className={parsed ? btnSecondary : btnPrimary}>
          {busy && !parsed ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
          {parsed ? "Choose another file" : "Choose .docx file"}
        </button>
        <button onClick={onCancel} disabled={busy} className={btnSecondary}>Cancel</button>
      </div>
    </div>
  );
}
