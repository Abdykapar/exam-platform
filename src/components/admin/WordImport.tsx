"use client";
import { useRef, useState } from "react";
import { AlertTriangle, Check, FileUp, Loader2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type DocxImport, type InstructorExam, type QuestionInput } from "@/lib/api";
import { OPTION_LETTERS } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg } from "./ui";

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
  const t = useTranslations("questions");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setParsed(null);
    setFileName(file.name);
    if (!file.name.toLowerCase().endsWith(".docx")) {
      setError(t("word.notDocx"));
      return;
    }
    setBusy(true);
    try {
      setParsed((await api.questions.parseDocx(exam._id, file)).data);
    } catch (err) {
      setError(errMsg(err, t("word.readFailed")));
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
      setError(errMsg(err, t("word.importFailed")));
    } finally {
      setBusy(false);
    }
  };

  const count = parsed?.questions.length ?? 0;

  return (
    <div className="bg-white rounded-2xl border-2 border-brand-200 p-5 space-y-4">
      <div>
        <h3 className="font-bold text-ink-900">{t("word.title")}</h3>
        <p className="text-xs text-ink-600 mt-1">
          {t.rich("word.help", { c: chunks => <code>{chunks}</code> })}
        </p>
      </div>

      {!parsed && (
        <pre className="text-xs bg-ink-50 border border-ink-200 rounded-xl p-3 text-ink-600 whitespace-pre-wrap">{t("word.example")}</pre>
      )}

      <ErrorBanner message={error} />

      <input ref={fileRef} type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden" onChange={e => pick(e.target.files?.[0])} />

      {parsed && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink-900">
            {fileName}: <span className="text-brand-700">{t("word.ready", { count })}</span>
            {parsed.errors.length > 0 && <span className="text-red-600">{t("word.problems", { count: parsed.errors.length })}</span>}
          </p>

          {(parsed.errors.length > 0 || parsed.warnings.length > 0) && (
            <ul className="text-xs space-y-1 max-h-40 overflow-y-auto">
              {parsed.errors.map((e, i) => (
                <li key={`e${i}`} className="flex gap-1.5 text-red-700">
                  <XCircle size={13} className="shrink-0 mt-px" /> {e.question ? t("word.questionN", { n: e.question }) : ""}{e.message}
                </li>
              ))}
              {parsed.warnings.map((w, i) => (
                <li key={`w${i}`} className="flex gap-1.5 text-amber-700">
                  <AlertTriangle size={13} className="shrink-0 mt-px" /> {w.question ? t("word.questionN", { n: w.question }) : ""}{w.message}
                </li>
              ))}
            </ul>
          )}

          {count > 0 && (
            <ol className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {parsed.questions.map((q, i) => {
                const right = correctSet(q);
                return (
                  <li key={i} className="border border-ink-200 rounded-xl p-3">
                    <p className="text-sm font-semibold text-ink-900 whitespace-pre-line">
                      {i + 1}. {q.text}
                      {q.type === "multiple" && <span className="ml-2 text-xs font-normal text-ink-400">{t("word.multiple")}</span>}
                    </p>
                    <ul className="mt-1.5 grid sm:grid-cols-2 gap-1">
                      {q.options.map((o, oi) => (
                        <li key={oi} className={`flex items-center gap-2 text-xs px-2 py-1 rounded-md ${right.has(oi) ? "bg-brand-50 text-brand-800 font-medium" : "text-ink-600"}`}>
                          <span className="font-bold w-3">{OPTION_LETTERS[oi]}</span>
                          <span className="flex-1 min-w-0 truncate">{o}</span>
                          {right.has(oi) && <Check size={12} className="text-brand-600 shrink-0" />}
                        </li>
                      ))}
                    </ul>
                    {q.explanation && <p className="mt-1.5 text-xs text-ink-600">💡 {q.explanation}</p>}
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
            {busy && <Loader2 size={16} className="animate-spin" />} {t("word.add", { count })}
          </button>
        )}
        <button onClick={() => fileRef.current?.click()} disabled={busy} className={parsed ? btnSecondary : btnPrimary}>
          {busy && !parsed ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
          {parsed ? t("word.another") : t("word.choose")}
        </button>
        <button onClick={onCancel} disabled={busy} className={btnSecondary}>{t("cancel")}</button>
      </div>
    </div>
  );
}
