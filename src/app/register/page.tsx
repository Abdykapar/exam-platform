"use client";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import { useFriendlyError } from "@/components/site/States";
import AuthShell, { authField, authInput } from "@/components/site/AuthShell";
import GoogleButton from "@/components/site/GoogleButton";

const ROLES = [
  { value: "student", label: "student", hint: "studentHint" },
  { value: "instructor", label: "teacher", hint: "teacherHint" },
] as const;

export default function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = use(searchParams);
  const redirectTo = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const t = useTranslations("auth");
  const friendly = useFriendlyError();
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", role: "student" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      // A code was just emailed; confirming is optional and can be skipped
      router.push(`/confirm-email?next=${encodeURIComponent(redirectTo)}`);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? friendly(err) : t("registerFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="register" next={next}>
      <h2 className="text-[28px] font-extrabold tracking-tight">{t("create")}</h2>

      {error && <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{error}</div>}

      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <div role="radiogroup" aria-label={t("iAm")} className="flex gap-2.5">
          {ROLES.map(r => {
            const on = form.role === r.value;
            return (
              <button key={r.value} type="button" role="radio" aria-checked={on} onClick={() => setForm(f => ({ ...f, role: r.value }))}
                className={`flex-1 flex flex-col items-start gap-0.5 p-3.5 rounded-xl border-[1.5px] text-left cursor-pointer transition-colors ${on ? "border-brand-600 bg-brand-50" : "border-ink-300 hover:border-brand-300"}`}>
                <span className="text-[15px] font-extrabold">{t(r.label)}</span>
                <span className="text-xs font-semibold text-ink-600">{t(r.hint)}</span>
              </button>
            );
          })}
        </div>
        <GoogleButton mode="signup" role={form.role} onSuccess={() => router.push(redirectTo)} onError={setError} />
        <div className="grid grid-cols-2 gap-3">
          <label className={authField}>{t("firstName")}
            <input type="text" autoComplete="given-name" value={form.firstName} onChange={set("firstName")} required className={authInput} />
          </label>
          <label className={authField}>{t("lastName")}
            <input type="text" autoComplete="family-name" value={form.lastName} onChange={set("lastName")} required className={authInput} />
          </label>
        </div>
        <label className={authField}>{t("email")}
          <input type="email" autoComplete="email" placeholder={t("emailPlaceholder")} value={form.email} onChange={set("email")} required className={authInput} />
        </label>
        <label className={authField}>{t("password")}
          <input type="password" autoComplete="new-password" placeholder={t("passwordHint")} value={form.password} onChange={set("password")}
            required minLength={8} className={authInput} />
        </label>
        <button type="submit" disabled={loading} className="btn-primary min-h-[52px] text-[15px]">
          {loading ? t("creating") : t("signup")}
        </button>
      </form>
    </AuthShell>
  );
}
