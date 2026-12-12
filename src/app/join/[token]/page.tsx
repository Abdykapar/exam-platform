"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { api, type InvitePreview } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AuthShell from "@/components/site/AuthShell";
import SchoolLogo from "@/components/school/SchoolLogo";
import { useFriendlyError } from "@/components/site/States";

/** Accept an emailed invitation to teach at a school. */
export default function JoinSchoolPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const t = useTranslations("joinSchool");
  const friendly = useFriendlyError();
  const router = useRouter();
  const { user, loading, setSession } = useAuth();
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.schools.previewInvite(token)
      .then(res => setInvite(res.data))
      .catch(err => setError(friendly(err)));
  }, [token, friendly]);

  const accept = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.schools.acceptInvite(token);
      setSession(res.token, res.data.user);
      router.push("/admin/school");
    } catch (err) {
      setError(friendly(err));
      setBusy(false);
    }
  };

  const next = encodeURIComponent(`/join/${token}`);

  return (
    <AuthShell mode="plain">
      <h2 className="text-[28px] font-extrabold tracking-tight">{t("title")}</h2>
      {error && <div role="alert" className="px-4 py-3 bg-[#FDECE4] rounded-xl text-sm text-[#9A3412] font-semibold">{error}</div>}

      {!invite ? (
        !error && <div className="h-28 rounded-xl bg-ink-50 animate-pulse" aria-hidden="true" />
      ) : (
        <>
          <div className="flex items-center gap-3 p-4 rounded-xl bg-ink-50">
            <SchoolLogo school={invite.school} className="w-12 h-12 rounded-xl text-3xl" />
            <div>
              <div className="text-lg font-extrabold">{invite.school.name}</div>
              <div className="text-[13px] font-semibold text-ink-600">{t("forEmail", { email: invite.email })}</div>
            </div>
          </div>
          <p className="text-[15px] text-ink-600">{t("lead")}</p>
          {loading ? null : user ? (
            <button type="button" onClick={accept} disabled={busy} className="btn-primary min-h-[52px] text-[15px]">
              {busy && <Loader2 size={16} className="animate-spin" />} {t("accept", { name: user.firstName })}
            </button>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-ink-600">{t("signInFirst")}</p>
              <Link href={`/login?next=${next}`} className="btn-primary min-h-[52px] text-[15px]">{t("login")}</Link>
              <Link href={`/register?next=${next}`} className="btn-secondary min-h-[52px] text-[15px]">{t("register")}</Link>
            </div>
          )}
        </>
      )}
      <Link href="/dashboard" className="text-sm font-bold text-brand-600 hover:text-brand-700">{t("toDashboard")}</Link>
    </AuthShell>
  );
}
