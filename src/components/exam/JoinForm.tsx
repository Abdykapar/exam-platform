"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useTranslations } from "next-intl";

const inputCls = "input min-h-12 text-[15px]";

/** sessionStorage key the take page reads the password from (logged-in students). */
export const examPasswordKey = (examId: string) => `exam-password:${examId}`;

/**
 * Entry to a password-protected exam. Visitors without an account (or with a
 * guest session from another exam) give their name and join as a guest;
 * logged-in students only give the password.
 */
export default function JoinForm({ examId }: { examId: string }) {
  const t = useTranslations("join");
  const router = useRouter();
  const { user, loading, setSession } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const asGuest = !user || !!user.isGuest;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (asGuest) {
        const res = await api.exams.join(examId, { firstName: firstName.trim(), lastName: lastName.trim(), password });
        setSession(res.token, res.data.user);
      } else {
        try {
          sessionStorage.setItem(examPasswordKey(examId), password);
        } catch {
          // Storage blocked: the take page will ask the student to come back here
        }
      }
      router.push(`/exams/${examId}/take`);
    } catch (err) {
      setError(err instanceof ApiError && err.status >= 400 && err.status < 500 ? err.message : t("failed"));
      setBusy(false);
    }
  };

  if (loading) return <div className="h-40 bg-ink-100 rounded-xl animate-pulse mb-3" />;

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
        <Lock size={14} className="text-brand-600" /> {t("needsPassword")}
      </p>
      {error && <div className="px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium">{error}</div>}
      {asGuest && (
        <div className="grid grid-cols-2 gap-2">
          <input className={inputCls} value={firstName} onChange={e => setFirstName(e.target.value)}
            placeholder={t("firstName")} required maxLength={50} autoComplete="given-name" aria-label={t("firstName")} />
          <input className={inputCls} value={lastName} onChange={e => setLastName(e.target.value)}
            placeholder={t("lastName")} required maxLength={50} autoComplete="family-name" aria-label={t("lastName")} />
        </div>
      )}
      <input type="password" className={inputCls} value={password} onChange={e => setPassword(e.target.value)}
        placeholder={t("password")} required maxLength={64} autoComplete="off" aria-label={t("password")} />
      <button type="submit" disabled={busy}
        className="btn-primary w-full min-h-[54px] text-base">
        {busy && <Loader2 size={16} className="animate-spin" />} {t("join")}
      </button>
      {!asGuest && user && (
        <p className="text-xs font-semibold text-ink-600 text-center">{t("joiningAs", { name: `${user.firstName} ${user.lastName}` })}</p>
      )}
    </form>
  );
}
