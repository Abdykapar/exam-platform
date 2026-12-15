"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, KeyRound, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useFriendlyError } from "@/components/site/States";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** What was typed: an exam id (pasted link or bare id), a code, or neither. */
export function parseExamRef(input: string): { id: string } | { code: string } | null {
  const text = input.trim();
  const id = text.match(/(?:^|\/exams\/)([a-f\d]{24})(?=$|[/?#])/i)?.[1];
  if (id) return { id: id.toLowerCase() };
  const code = text.toUpperCase().replace(/[\s-]/g, "");
  return code.length === 6 && [...code].every(c => ALPHABET.includes(c)) ? { code } : null;
}

/** "Have an exam code?": opens the exam page for a code, an exam link or an exam id. */
export default function ExamCodeForm({ className = "" }: { className?: string }) {
  const t = useTranslations("examCode");
  const friendly = useFriendlyError();
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const ref = parseExamRef(value);
    if (!ref) return setError(t("invalid"));
    if ("id" in ref) return router.push(`/exams/${ref.id}`);
    setBusy(true);
    try {
      const res = await api.exams.byCode(ref.code);
      router.push(`/exams/${res.data.exam._id}`);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 404 ? t("notFound")
        : err instanceof ApiError && err.status === 429 ? t("tooMany")
        : friendly(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={className} noValidate>
      <label htmlFor="exam-code" className="flex items-center gap-2 text-sm font-bold text-ink-900 mb-2">
        <KeyRound size={16} className="text-brand-600" aria-hidden="true" /> {t("label")}
      </label>
      <div className="flex gap-2 max-w-[440px]">
        <input id="exam-code" value={value} onChange={e => { setValue(e.target.value); setError(""); }}
          placeholder={t("placeholder")} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={200}
          aria-invalid={!!error} aria-describedby="exam-code-hint"
          className="input flex-1 min-w-0 font-semibold tracking-wide" />
        <button type="submit" disabled={busy || !value.trim()} className="btn-primary shrink-0">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />} {t("go")}
        </button>
      </div>
      <p id="exam-code-hint" role={error ? "alert" : undefined}
        className={`mt-1.5 text-[13px] ${error ? "text-[#9A3412] font-semibold" : "text-ink-600"}`}>
        {error || t("hint")}
      </p>
    </form>
  );
}
