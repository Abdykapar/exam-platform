"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { api, type SignInMethods } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import Sidebar from "@/components/dashboard/Sidebar";
import { authField, authInput } from "@/components/site/AuthShell";
import { useFriendlyError } from "@/components/site/States";

const MIN_PASSWORD = 8;

function Banner({ kind, children }: { kind: "error" | "ok"; children: ReactNode }) {
  return kind === "error"
    ? <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{children}</div>
    : <div role="status" className="px-4 py-3 bg-brand-50 rounded-xl text-sm text-brand-700 font-semibold">{children}</div>;
}

function PasswordInput({ id, label, value, onChange, autoComplete, hint }: {
  id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; hint?: string;
}) {
  const t = useTranslations("auth");
  const [show, setShow] = useState(false);
  return (
    <div className={authField}>
      <label htmlFor={id}>{label}</label>
      <span className="relative">
        <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} value={value} required
          onChange={e => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} className={`${authInput} pr-12`} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? t("hide") : t("show")}
          className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-ink-600 hover:text-ink-900 cursor-pointer">
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
      {hint && <span id={`${id}-hint`} className="font-semibold text-ink-600">{hint}</span>}
    </div>
  );
}

function ProfileCard() {
  const t = useTranslations("settings");
  const friendly = useFriendlyError();
  const { user, updateUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  if (!user) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.auth.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      updateUser(res.data.user);
      setMsg({ kind: "ok", text: t("saved") });
    } catch (err) {
      setMsg({ kind: "error", text: friendly(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="profile-title" className="card p-6 sm:p-7 flex flex-col gap-5">
      <h2 id="profile-title" className="text-xl font-extrabold">{t("profile")}</h2>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <label className={authField}>{t("firstName")}
            <input autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} required maxLength={50} className={authInput} />
          </label>
          <label className={authField}>{t("lastName")}
            <input autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} required maxLength={50} className={authInput} />
          </label>
        </div>
        <label className={authField}>{t("email")}
          <input type="email" value={user.email} readOnly aria-describedby="email-hint" className={`${authInput} bg-ink-50 text-ink-600`} />
          <span id="email-hint" className="font-semibold text-ink-600">{t("emailHint")}</span>
        </label>
        {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
        <button type="submit" disabled={saving} className="btn-primary self-start">{saving ? t("saving") : t("saveProfile")}</button>
      </form>
    </section>
  );
}

function PasswordCard({ methods, onChanged }: { methods: SignInMethods | null; onChanged: (m: SignInMethods) => void }) {
  const t = useTranslations("settings");
  const friendly = useFriendlyError();
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  if (!user) return null;

  if (user.isGuest) {
    return (
      <section aria-labelledby="password-title" className="card p-6 sm:p-7 flex flex-col gap-3">
        <h2 id="password-title" className="text-xl font-extrabold">{t("password")}</h2>
        <p className="text-[15px] text-ink-600">{t("guest")}</p>
      </section>
    );
  }

  // Until /auth/me answers, assume a password account: the usual case
  const hasPassword = methods?.hasPassword ?? true;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (next.length < MIN_PASSWORD) return setMsg({ kind: "error", text: t("tooShort") });
    if (next !== repeat) return setMsg({ kind: "error", text: t("mismatch") });
    setSaving(true);
    try {
      const res = await api.auth.changePassword({ currentPassword: hasPassword ? current : undefined, newPassword: next });
      onChanged(res.data.account);
      setCurrent(""); setNext(""); setRepeat("");
      setMsg({ kind: "ok", text: hasPassword ? t("passwordChanged") : t("passwordSet") });
    } catch (err) {
      setMsg({ kind: "error", text: friendly(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="password-title" className="card p-6 sm:p-7 flex flex-col gap-5">
      <div>
        <h2 id="password-title" className="text-xl font-extrabold">{hasPassword ? t("changePassword") : t("setPassword")}</h2>
        {!hasPassword && <p className="text-[15px] text-ink-600 mt-1">{t("googleNoPassword")}</p>}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-5">
        {/* Lets password managers file the new password under the right account */}
        <input type="email" autoComplete="username" value={user.email} readOnly hidden />
        {hasPassword && (
          <div className="flex flex-col gap-1.5">
            <PasswordInput id="pw-current" label={t("current")} value={current} onChange={setCurrent} autoComplete="current-password" />
            <Link href={`/forgot-password?email=${encodeURIComponent(user.email)}`}
              className="self-start text-[13px] font-bold text-brand-600 hover:text-brand-700">{t("forgot")}</Link>
          </div>
        )}
        <PasswordInput id="pw-new" label={t("new")} value={next} onChange={setNext} autoComplete="new-password" hint={t("hint")} />
        <PasswordInput id="pw-repeat" label={t("repeat")} value={repeat} onChange={setRepeat} autoComplete="new-password" />
        {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
        <button type="submit" disabled={saving} className="btn-primary self-start">
          {saving ? t("saving") : hasPassword ? t("changePassword") : t("setPassword")}
        </button>
      </form>
    </section>
  );
}

/** The signed-in user's name, email and password. */
export default function SettingsPage() {
  const t = useTranslations("settings");
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [methods, setMethods] = useState<SignInMethods | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login?next=/dashboard/settings");
      return;
    }
    // Only /auth/me says whether the account has a password (Google-only accounts don't)
    api.auth.getMe().then(r => setMethods(r.data.account)).catch(() => undefined);
  }, [loading, user, router]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ink-50 flex flex-col lg:flex-row">
      <Sidebar user={user} onLogout={() => { logout(); router.push("/"); }} />
      <main className="flex-1 min-w-0 p-4 sm:p-8 flex flex-col gap-6 max-w-3xl">
        <div>
          <h1 className="mb-1 text-[28px] sm:text-[30px] font-extrabold tracking-tight">{t("title")}</h1>
          <p className="text-[15px] text-ink-600">{t("lead")}</p>
        </div>
        <ProfileCard key={user._id} />
        <PasswordCard methods={methods} onChanged={setMethods} />
      </main>
    </div>
  );
}
