"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { CircleCheck, CircleX } from "lucide-react";
import Navbar from "@/components/Navbar";
import { MiniFooter } from "@/components/site/Brand";
import { ErrorState, useFriendlyError } from "@/components/site/States";
import { api, ApiError, type Certificate } from "@/lib/api";
import { formatDate } from "@/lib/format";

const ID_FORMAT = /^BLM-\d{4}-\d{6}$/;

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "valid"; cert: Certificate }
  | { status: "notFound"; id: string }
  | { status: "error"; message: string };

export default function VerifyView({ initialId = "" }: { initialId?: string }) {
  const t = useTranslations("verify");
  const friendly = useFriendlyError();
  const [input, setInput] = useState(initialId.toUpperCase());
  const normalized = initialId.trim().toUpperCase();
  const autoCheck = ID_FORMAT.test(normalized);
  const [formatError, setFormatError] = useState(!!initialId && !autoCheck);
  const [state, setState] = useState<State>(autoCheck ? { status: "loading" } : { status: "idle" });

  /** Looks the id up and resolves to the state to show. */
  const lookup = useCallback((id: string): Promise<State> =>
    api.certificates.verify(id)
      .then((r): State => ({ status: "valid", cert: r.data.certificate }))
      .catch((err): State => err instanceof ApiError && err.status === 404
        ? { status: "notFound", id }
        : { status: "error", message: friendly(err) }), [friendly]);

  const check = (raw: string) => {
    const id = raw.trim().toUpperCase();
    if (!ID_FORMAT.test(id)) { setFormatError(true); return; }
    setFormatError(false);
    setState({ status: "loading" });
    window.history.replaceState(null, "", `/verify/${encodeURIComponent(id)}`);
    lookup(id).then(setState);
  };

  // An id in the link (/verify/BLM-… or ?id=…) is checked straight away
  useEffect(() => { if (autoCheck) lookup(normalized).then(setState); }, [autoCheck, normalized, lookup]);

  const onSubmit = (e: FormEvent) => { e.preventDefault(); check(input); };
  const b = (c: React.ReactNode) => <strong className="text-ink-900">{c}</strong>;

  return (
    <div className="min-h-screen flex flex-col bg-ink-50">
      <Navbar />
      <main className="flex-1 w-full max-w-[1080px] mx-auto px-4 sm:px-8 pt-10 sm:pt-12 pb-[72px] flex flex-col gap-7">
        <section className="text-center">
          <h1 className="mb-2.5 text-[32px] sm:text-[40px] font-extrabold tracking-tight">{t("title")}</h1>
          <p className="mx-auto mb-6 text-[17px] text-ink-600 max-w-[560px]">{t("lead")}</p>
          <form onSubmit={onSubmit} className="flex flex-wrap gap-2.5 justify-center max-w-[640px] mx-auto" noValidate>
            <label className="flex-[1_1_280px] text-left"><span className="sr-only-b">{t("label")}</span>
              <input type="text" value={input} onChange={e => setInput(e.target.value)} placeholder={t("placeholder")}
                aria-invalid={formatError} aria-describedby="verify-format" autoCapitalize="characters" spellCheck={false}
                className={`w-full min-h-[54px] px-[18px] rounded-[14px] border bg-white font-bold text-[17px] tracking-[0.04em] uppercase placeholder:normal-case placeholder:font-semibold placeholder:text-ink-400 outline-none focus:ring-2 focus:ring-brand-600/25 ${formatError ? "border-[#C2410C]" : "border-ink-300 focus:border-brand-600"}`} />
            </label>
            <button type="submit" disabled={state.status === "loading"} className="btn-primary min-h-[54px] px-7 flex-[1_0_auto] sm:flex-none">
              {state.status === "loading" ? t("checking") : t("button")}
            </button>
          </form>
          <p id="verify-format" className={`mt-3 text-sm font-semibold ${formatError ? "text-[#9A3412]" : "text-ink-600"}`}>{t("format")}</p>
        </section>

        {state.status === "loading" && <div className="h-80 rounded-[20px] bg-white animate-pulse" aria-label={t("checking")} />}

        {state.status === "error" && <ErrorState message={state.message} onRetry={() => check(input)} />}

        {state.status === "notFound" && (
          <div role="status" className="flex flex-wrap items-center gap-3.5 bg-[#FDECE4] border border-[#F3C7B2] text-[#9A3412] rounded-2xl px-5 py-4">
            <span aria-hidden="true" className="w-9 h-9 rounded-full bg-[#C2410C] text-white inline-flex items-center justify-center shrink-0"><CircleX size={20} /></span>
            <div className="flex-[1_1_260px]">
              <div className="text-base font-extrabold">{t("notFound")}</div>
              <div className="text-sm font-semibold">{t("notFoundText", { id: state.id })}</div>
            </div>
          </div>
        )}

        {state.status === "valid" && (
          <>
            <div role="status" className="flex flex-wrap items-center gap-3.5 bg-brand-100 border border-brand-300 text-brand-700 rounded-2xl px-5 py-4">
              <span aria-hidden="true" className="w-9 h-9 rounded-full bg-brand-600 text-white inline-flex items-center justify-center shrink-0"><CircleCheck size={20} /></span>
              <div className="flex-[1_1_260px]">
                <div className="text-base font-extrabold">{t("valid")}</div>
                <div className="text-sm font-semibold">{t("validText", { issuer: "Bilim", date: formatDate(state.cert.issuedAt) })}</div>
              </div>
            </div>

            <section aria-label={t("preview")} className="bg-white rounded-[20px] p-2.5 sm:p-3.5 shadow-[0_30px_60px_-30px_rgba(11,31,26,.35)]">
              <div className="border-2 border-brand-600 rounded-xl px-5 py-8 sm:px-14 sm:py-12 bg-[linear-gradient(180deg,#ffffff_0%,#F7FBFA_100%)]">
                <div className="flex flex-wrap justify-between items-start gap-6 mb-10">
                  <div className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="w-10 h-10 rounded-xl bg-brand-600 text-white inline-flex items-center justify-center font-extrabold text-[22px]">b</span>
                    <span className="font-extrabold text-2xl tracking-tight">Bilim</span>
                  </div>
                  <div className="sm:text-right text-[13px] font-bold text-ink-600">{t("idLabel")}<br />
                    <span className="text-ink-900 text-[15px] tracking-[0.04em]">{state.cert.id}</span>
                  </div>
                </div>
                <div className="text-sm font-extrabold text-brand-600 uppercase tracking-[0.14em] mb-3.5">{t("kicker")}</div>
                <div className="text-base text-ink-600 mb-2">{t("certifies")}</div>
                <div className="text-[30px] sm:text-[44px] font-extrabold tracking-tight mb-3.5 break-words">{state.cert.holderName}</div>
                <div className="text-[17px] leading-relaxed text-ink-600 max-w-[640px] mb-9">
                  {t.rich("passedText", { exam: state.cert.examTitle, score: state.cert.score, b })}{" "}
                  {t("passedCount", { correct: state.cert.correctCount, total: state.cert.totalQuestions })}
                </div>
                <div className="flex flex-wrap gap-x-10 gap-y-4 border-t border-ink-200 pt-6 text-sm">
                  <div><div className="font-bold text-ink-600 mb-1">{t("date")}</div><div className="font-extrabold">{formatDate(state.cert.issuedAt)}</div></div>
                  <div><div className="font-bold text-ink-600 mb-1">{t("issuer")}</div><div className="font-extrabold">{state.cert.issuer}</div></div>
                  <div><div className="font-bold text-ink-600 mb-1">{t("verifyAt")}</div><div className="font-extrabold">bilim.biz/verify</div></div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
      <MiniFooter />
    </div>
  );
}
