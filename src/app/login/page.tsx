"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import AuthShell, { authField, authInput } from "@/components/site/AuthShell";
import { useFriendlyError } from "@/components/site/States";
import GoogleButton from "@/components/site/GoogleButton";

// Off unless explicitly enabled (never set it in production)
const DEMO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO === "true";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = use(searchParams);
  // Only allow relative paths, so ?next= cannot redirect to another site
  const redirectTo = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const t = useTranslations("auth");
  const friendly = useFriendlyError();
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      router.push(redirectTo);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? friendly(err) : t("loginFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="login" next={next}>
      <h2 className="text-[28px] font-extrabold tracking-tight">{t("welcome")}</h2>

      {error && <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{error}</div>}

      <GoogleButton mode="signin" onSuccess={() => router.push(redirectTo)} onError={setError} />

      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <label className={authField}>{t("email")}
          <input type="email" autoComplete="email" placeholder={t("emailPlaceholder")} value={email} onChange={e => setEmail(e.target.value)} required className={authInput} />
        </label>
        <div className={authField}>
          <span className="flex justify-between gap-3">
            <label htmlFor="login-password">{t("password")}</label>
            <Link href={email ? `/forgot-password?email=${encodeURIComponent(email)}` : "/forgot-password"} className="font-bold text-brand-600 hover:text-brand-700">{t("forgot")}</Link>
          </span>
          <span className="relative">
            <input id="login-password" type={showPw ? "text" : "password"} autoComplete="current-password" value={password}
              onChange={e => setPassword(e.target.value)} required className={`${authInput} pr-12`} />
            <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? t("hide") : t("show")}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-ink-600 hover:text-ink-900 cursor-pointer">
              {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </div>
        <button type="submit" disabled={loading} className="btn-primary min-h-[52px] text-[15px]">
          {loading ? t("loggingIn") : t("login")}
        </button>
      </form>

      {DEMO_ENABLED && (
        <>
          <div className="flex items-center gap-3 text-[13px] font-bold text-ink-600">
            <span className="flex-1 h-px bg-ink-200" />{t("orDemo")}<span className="flex-1 h-px bg-ink-200" />
          </div>
          <button type="button" onClick={() => { setEmail("student@exampro.com"); setPassword("password123"); }}
            className="btn-secondary min-h-[52px] text-[15px]">
            {t("demo")}
          </button>
        </>
      )}
    </AuthShell>
  );
}
