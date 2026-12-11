"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import AuthShell, { authField, authInput } from "@/components/site/AuthShell";
import { useFriendlyError } from "@/components/site/States";
import { codeInput, onlyDigits, useCountdown } from "@/components/site/codes";

export default function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const params = use(searchParams);
  const t = useTranslations("forgot");
  const ta = useTranslations("auth");
  const friendly = useFriendlyError();
  const { setSession } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown();

  const fail = (err: unknown) => setError(err instanceof ApiError ? friendly(err) : t("failed"));

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(""); setInfo(""); setBusy(true);
    try {
      await api.auth.forgotPassword(email.trim());
      setStep("code");
      setInfo(t("sent", { email: email.trim() }));
      setWait(60);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setInfo(""); setBusy(true);
    try {
      const res = await api.auth.resetPassword({ email: email.trim(), code, password });
      setSession(res.token, res.data.user);
      router.push("/dashboard");
    } catch (err) {
      fail(err);
      setBusy(false);
    }
  };

  return (
    <AuthShell mode="plain">
      <h2 className="text-[28px] font-extrabold tracking-tight">{t("title")}</h2>
      {step === "email" && <p className="text-[15px] text-ink-600 -mt-2">{t("intro")}</p>}

      {error && <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{error}</div>}
      {info && <div role="status" className="px-4 py-3 bg-brand-50 rounded-xl text-sm text-brand-700 font-semibold">{info}</div>}

      {step === "email" ? (
        <form className="flex flex-col gap-5" onSubmit={sendCode}>
          <label className={authField}>{ta("email")}
            <input type="email" autoComplete="email" placeholder={ta("emailPlaceholder")} required autoFocus
              value={email} onChange={e => setEmail(e.target.value)} className={authInput} />
          </label>
          <button type="submit" disabled={busy} className="btn-primary min-h-[52px] text-[15px]">
            {busy ? t("sending") : t("send")}
          </button>
        </form>
      ) : (
        <>
          <form className="flex flex-col gap-5" onSubmit={reset}>
            <label className={authField}>{t("codeLabel")}
              <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" required autoFocus
                value={code} onChange={e => setCode(onlyDigits(e.target.value))} className={codeInput} placeholder="000000" />
            </label>
            <div className={authField}>
              <label htmlFor="new-password">{t("newPassword")}</label>
              <span className="relative">
                <input id="new-password" type={showPw ? "text" : "password"} autoComplete="new-password" minLength={8} required
                  placeholder={ta("passwordHint")} value={password} onChange={e => setPassword(e.target.value)} className={`${authInput} w-full pr-12`} />
                <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? ta("hide") : ta("show")}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-ink-600 hover:text-ink-900 cursor-pointer">
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </div>
            <button type="submit" disabled={busy || code.length !== 6} className="btn-primary min-h-[52px] text-[15px]">
              {busy ? t("saving") : t("save")}
            </button>
          </form>
          <div className="flex flex-wrap justify-between gap-3 text-sm font-bold">
            <button type="button" onClick={() => sendCode()} disabled={wait > 0 || busy}
              className="min-h-11 text-brand-600 hover:text-brand-700 disabled:text-ink-400 cursor-pointer disabled:cursor-default">
              {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
            </button>
            <button type="button" onClick={() => { setStep("email"); setCode(""); setInfo(""); setError(""); }}
              className="min-h-11 text-ink-600 hover:text-ink-900 cursor-pointer">{t("otherEmail")}</button>
          </div>
        </>
      )}

      <Link href="/login" className="text-sm font-bold text-ink-600 hover:text-ink-900">{t("back")}</Link>
    </AuthShell>
  );
}
