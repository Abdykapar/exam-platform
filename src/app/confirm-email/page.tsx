"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { MailCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import AuthShell, { authField } from "@/components/site/AuthShell";
import { useFriendlyError } from "@/components/site/States";
import { codeInput, onlyDigits, safeNext, useCountdown, waitSeconds } from "@/components/site/codes";

export default function ConfirmEmailPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = use(searchParams);
  const redirectTo = safeNext(next);
  const t = useTranslations("confirm");
  const friendly = useFriendlyError();
  const { user, loading, updateUser } = useAuth();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(`/confirm-email?next=${redirectTo}`)}`);
    else if (user.isGuest) router.replace("/");
  }, [loading, user, router, redirectTo]);

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo(""); setBusy(true);
    try {
      const res = await api.auth.confirmEmail(code);
      updateUser(res.data.user);
    } catch (err) {
      setError(err instanceof ApiError ? friendly(err) : t("failed"));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(""); setInfo("");
    try {
      await api.auth.sendConfirmation();
      setInfo(t("resent"));
      setWait(60);
    } catch (err) {
      const s = err instanceof ApiError ? waitSeconds(err) : 0;
      if (s) setWait(s);
      setError(err instanceof ApiError ? friendly(err) : t("failed"));
    }
  };

  if (!user || user.isGuest) return <AuthShell mode="plain"><div className="h-40" aria-busy="true" /></AuthShell>;

  if (user.emailVerified) {
    return (
      <AuthShell mode="plain">
        <div className="flex flex-col items-start gap-4">
          <span className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 inline-flex items-center justify-center"><MailCheck size={24} aria-hidden="true" /></span>
          <h2 className="text-[28px] font-extrabold tracking-tight">{t("doneTitle")}</h2>
          <p className="text-[15px] text-ink-600">{t("doneText", { email: user.email })}</p>
          <Link href={redirectTo} className="btn-primary min-h-[52px] w-full text-[15px]">{t("continue")}</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell mode="plain">
      <h2 className="text-[28px] font-extrabold tracking-tight">{t("title")}</h2>
      <p className="text-[15px] text-ink-600 -mt-2">{t.rich("text", { email: user.email, b: c => <strong className="text-ink-900">{c}</strong> })}</p>

      {error && <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{error}</div>}
      {info && <div role="status" className="px-4 py-3 bg-brand-50 rounded-xl text-sm text-brand-700 font-semibold">{info}</div>}

      <form className="flex flex-col gap-5" onSubmit={confirm}>
        <label className={authField}>{t("codeLabel")}
          <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" required autoFocus
            value={code} onChange={e => setCode(onlyDigits(e.target.value))} className={codeInput} placeholder="000000" />
        </label>
        <button type="submit" disabled={busy || code.length !== 6} className="btn-primary min-h-[52px] text-[15px]">
          {busy ? t("confirming") : t("confirm")}
        </button>
      </form>

      <div className="flex flex-wrap justify-between gap-3 text-sm font-bold">
        <button type="button" onClick={resend} disabled={wait > 0} className="min-h-11 text-brand-600 hover:text-brand-700 disabled:text-ink-400 cursor-pointer disabled:cursor-default">
          {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
        </button>
        <Link href={redirectTo} className="min-h-11 inline-flex items-center text-ink-600 hover:text-ink-900">{t("skip")}</Link>
      </div>
    </AuthShell>
  );
}
