"use client";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError, type RegisterInput } from "@/lib/api";
import { suggestSubdomain, useSubdomainCheck } from "@/components/school/useSubdomainCheck";
import { APP_DOMAIN } from "@/lib/site";
import { useFriendlyError } from "@/components/site/States";
import AuthShell, { authField, authInput } from "@/components/site/AuthShell";
import GoogleButton from "@/components/site/GoogleButton";

const ROLES = [
  { value: "student", label: "student", hint: "studentHint" },
  { value: "instructor", label: "teacher", hint: "teacherHint" },
  { value: "school", label: "school", hint: "schoolHint" },
] as const;
type Kind = (typeof ROLES)[number]["value"];

export default function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string; code?: string }> }) {
  const { next, code } = use(searchParams);
  const t = useTranslations("auth");
  const friendly = useFriendlyError();
  const { register } = useAuth();
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("student");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [school, setSchool] = useState({ name: "", subdomain: "", city: "" });
  const [subdomainEdited, setSubdomainEdited] = useState(false);
  const [joinCode, setJoinCode] = useState(code ?? "");
  const [showCode, setShowCode] = useState(!!code);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isSchool = kind === "school";
  const sub = useSubdomainCheck(school.subdomain.trim().toLowerCase(), isSchool);
  const fallback = isSchool ? "/admin/school" : "/dashboard";
  const redirectTo = next?.startsWith("/") && !next.startsWith("//") ? next : fallback;

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  const setSchoolName = (name: string) =>
    setSchool(s => ({ ...s, name, subdomain: subdomainEdited ? s.subdomain : suggestSubdomain(name) }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (isSchool && sub.result && !sub.result.available) return setError(sub.result.message ?? t("subdomainTaken"));
    setLoading(true);
    try {
      const body: RegisterInput = { ...form, role: isSchool ? "instructor" : kind };
      if (isSchool) body.school = { name: school.name.trim(), subdomain: school.subdomain.trim().toLowerCase(), city: school.city.trim() || undefined };
      else if (showCode && joinCode.trim()) body.joinCode = joinCode.trim();
      await register(body);
      // A code was just emailed; confirming is optional and can be skipped
      router.push(`/confirm-email?next=${encodeURIComponent(redirectTo)}`);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? friendly(err) : t("registerFailed"));
    } finally {
      setLoading(false);
    }
  };

  /** After a Google sign-up, the join code still has to be sent. */
  const afterGoogle = async () => {
    if (showCode && joinCode.trim()) {
      try {
        await api.schools.join(joinCode.trim());
      } catch (err) {
        // The account exists; they can retry the code from the dashboard
        setError(friendly(err));
        return;
      }
    }
    router.push(redirectTo);
  };

  return (
    <AuthShell mode="register" next={next}>
      <h2 className="text-[28px] font-extrabold tracking-tight">{t("create")}</h2>

      {error && <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{error}</div>}

      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <div role="radiogroup" aria-label={t("iAm")} className="grid grid-cols-3 gap-2.5">
          {ROLES.map(r => {
            const on = kind === r.value;
            return (
              <button key={r.value} type="button" role="radio" aria-checked={on} onClick={() => setKind(r.value)}
                className={`flex flex-col items-start gap-0.5 p-3.5 rounded-xl border-[1.5px] text-left cursor-pointer transition-colors ${on ? "border-brand-600 bg-brand-50" : "border-ink-300 hover:border-brand-300"}`}>
                <span className="text-[15px] font-extrabold">{t(r.label)}</span>
                <span className="text-xs font-semibold text-ink-600">{t(r.hint)}</span>
              </button>
            );
          })}
        </div>

        {isSchool ? (
          <fieldset className="flex flex-col gap-4 p-4 rounded-xl bg-ink-50">
            <legend className="sr-only-b">{t("schoolDetails")}</legend>
            <label className={authField}>{t("schoolName")}
              <input type="text" value={school.name} onChange={e => setSchoolName(e.target.value)} required minLength={2} maxLength={120}
                placeholder={t("schoolNamePlaceholder")} className={authInput} />
            </label>
            <label className={authField}>{t("subdomain")}
              <span className="flex items-stretch">
                <input type="text" value={school.subdomain} required minLength={3} maxLength={31} autoCapitalize="none" spellCheck={false}
                  onChange={e => { setSubdomainEdited(true); setSchool(s => ({ ...s, subdomain: e.target.value })); }}
                  aria-describedby="subdomain-status" className={`${authInput} rounded-r-none flex-1 min-w-0`} />
                <span className="inline-flex items-center px-3 rounded-r-xl border border-l-0 border-ink-300 bg-white text-sm font-bold text-ink-600">
                  .{APP_DOMAIN}
                </span>
              </span>
              <span id="subdomain-status" aria-live="polite" className="min-h-5 text-xs font-semibold">
                {sub.checking ? (
                  <span className="inline-flex items-center gap-1 text-ink-600"><Loader2 size={12} className="animate-spin" />{t("subdomainChecking")}</span>
                ) : sub.result?.available ? (
                  <span className="inline-flex items-center gap-1 text-brand-700"><Check size={12} />{t("subdomainFree", { url: `${sub.result.subdomain}.${APP_DOMAIN}` })}</span>
                ) : sub.result ? (
                  <span className="inline-flex items-center gap-1 text-[#9A3412]"><X size={12} />{sub.result.message}</span>
                ) : (
                  <span className="text-ink-600">{t("subdomainHint")}</span>
                )}
              </span>
            </label>
            <label className={authField}>{t("city")}
              <input type="text" value={school.city} onChange={e => setSchool(s => ({ ...s, city: e.target.value }))} maxLength={80} className={authInput} />
            </label>
            <p className="text-xs font-semibold text-ink-600">{t("schoolReview")}</p>
          </fieldset>
        ) : (
          <>
            <GoogleButton mode="signup" role={kind} onSuccess={() => void afterGoogle()} onError={setError} />
            {showCode ? (
              <label className={authField}>{t("joinCode")}
                <input type="text" value={joinCode} onChange={e => setJoinCode(e.target.value)} maxLength={20} autoCapitalize="characters"
                  spellCheck={false} placeholder="7KQ4M-XW2P" className={`${authInput} font-mono tracking-wider`} />
                <span className="text-xs font-semibold text-ink-600">{t("joinCodeHint")}</span>
              </label>
            ) : (
              <button type="button" onClick={() => setShowCode(true)} className="self-start text-sm font-bold text-brand-600 hover:text-brand-700 cursor-pointer">
                {t("haveJoinCode")}
              </button>
            )}
          </>
        )}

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
          {loading ? t("creating") : isSchool ? t("signupSchool") : t("signup")}
        </button>
      </form>
    </AuthShell>
  );
}
