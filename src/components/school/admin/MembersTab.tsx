"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Mail, RefreshCw, Trash2, UserCheck, UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type JoinCode, type SchoolInvite, type SchoolMember } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";

/** "2026-12-31T…" → "2026-12-31" for <input type="date">, in local time. */
const toDateInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  const t = useTranslations("schoolAdmin.members");
  return (
    <button type="button" className={btnSecondary}
      onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}>
      {done ? <Check size={15} /> : <Copy size={15} />} {done ? t("copied") : label}
    </button>
  );
}

/** Join code, requests to approve, email invitations and the teacher list. Owner only. */
export default function MembersTab() {
  const [code, setCode] = useState<JoinCode | null>(null);
  const [members, setMembers] = useState<SchoolMember[] | null>(null);
  const [invites, setInvites] = useState<SchoolInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const t = useTranslations("schoolAdmin.members");
  const tc = useTranslations("schoolAdmin.common");

  const load = useCallback(() => {
    Promise.all([api.schools.joinCode(), api.schools.members(), api.schools.invites()])
      .then(([c, m, i]) => { setCode(c.data.joinCode); setMembers(m.data.members); setInvites(i.data.invites); })
      .catch(err => setError(errMsg(err, t("loadFailed"))));
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const act = async (key: string, action: () => Promise<unknown>, done?: string) => {
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await action();
      if (done) setNotice(done);
      load();
    } catch (err) {
      setError(errMsg(err, tc("actionFailed")));
    } finally {
      setBusy(null);
    }
  };

  const saveCode = (body: Parameters<typeof api.schools.updateJoinCode>[0]) =>
    act("code", async () => setCode((await api.schools.updateJoinCode(body)).data.joinCode));

  const pending = members?.filter(m => m.status === "pending") ?? [];
  const active = members?.filter(m => m.status === "active") ?? [];
  const shareLink = code && typeof window !== "undefined" ? `${window.location.origin}/register?code=${code.code}` : "";
  const name = (m: SchoolMember) => (m.user ? `${m.user.firstName} ${m.user.lastName}` : t("deletedUser"));

  return (
    <div className="space-y-6">
      <ErrorBanner message={error} />
      {notice && <p className="px-4 py-3 bg-brand-50 border border-brand-100 rounded-xl text-sm text-brand-700 font-medium">{notice}</p>}

      <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold">{t("codeTitle")}</h2>
          <p className="text-sm text-ink-600">
            {t("codeLead")}
          </p>
        </div>
        {!code ? (
          <div className="h-16 bg-ink-50 rounded-xl animate-pulse" />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`font-mono text-2xl font-extrabold tracking-[0.15em] px-4 py-2 rounded-xl bg-ink-50 ${code.enabled ? "" : "line-through text-ink-400"}`}>
                {code.code}
              </span>
              <CopyButton text={code.code} label={t("copyCode")} />
              <CopyButton text={shareLink} label={t("copyLink")} />
              <button type="button" className={btnSecondary} disabled={busy !== null}
                onClick={() => confirm(t("confirmNewCode")) &&
                  act("code", async () => setCode((await api.schools.regenerateJoinCode()).data.joinCode))}>
                <RefreshCw size={15} /> {t("newCode")}
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 items-start">
              <label className="flex items-center gap-2 text-sm text-ink-900 cursor-pointer sm:mt-8">
                <input type="checkbox" checked={code.enabled} disabled={busy !== null} onChange={e => saveCode({ enabled: e.target.checked })}
                  className="w-4 h-4 rounded accent-brand-600" />
                {t("codeActive")}
              </label>
              <Field label={t("expires")} hint={t("expiresHint")}>
                <input type="date" className={inputCls} value={toDateInput(code.expiresAt)} disabled={busy !== null}
                  onChange={e => saveCode({ expiresAt: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null })} />
              </Field>
              <Field label={t("maxUses")} hint={t("maxUsesHint", { count: code.uses })}>
                <input type="number" min={0} max={1000} className={inputCls} defaultValue={code.maxUses} key={code.maxUses} disabled={busy !== null}
                  onBlur={e => Number(e.target.value) !== code.maxUses && saveCode({ maxUses: Number(e.target.value) || 0 })} />
              </Field>
            </div>
          </>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-3">
        <h2 className="text-lg font-extrabold">{t("requests")} {pending.length > 0 && <span className="text-brand-600">({pending.length})</span>}</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-ink-600">{t("noRequests")}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {pending.map(m => (
              <li key={m._id} className="py-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-48">
                  <div className="font-semibold">{name(m)}</div>
                  <div className="text-xs text-ink-600">{m.user?.email} · {t("asked", { date: formatDate(m.requestedAt) })}</div>
                </div>
                <button type="button" className={btnPrimary} disabled={busy !== null}
                  onClick={() => act(m._id, () => api.schools.approve(m._id), t("joined", { name: name(m) }))}>
                  {busy === m._id ? <Loader2 size={15} className="animate-spin" /> : <UserCheck size={15} />} {t("approve")}
                </button>
                <button type="button" className={btnSecondary} disabled={busy !== null}
                  onClick={() => act(m._id, () => api.schools.reject(m._id))}>
                  <UserX size={15} /> {t("reject")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold">{t("inviteTitle")}</h2>
          <p className="text-sm text-ink-600">{t("inviteLead")}</p>
        </div>
        <form className="flex flex-wrap gap-2"
          onSubmit={e => {
            e.preventDefault();
            const email = inviteEmail.trim();
            act("invite", async () => { await api.schools.invite(email); setInviteEmail(""); }, t("inviteSent", { email }));
          }}>
          <input type="email" required className={`${inputCls} flex-1 min-w-56`} placeholder="teacher@example.com"
            value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy !== null}>
            {busy === "invite" ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />} {t("sendInvite")}
          </button>
        </form>
        {invites.length > 0 && (
          <ul className="divide-y divide-ink-100 text-sm">
            {invites.map(i => (
              <li key={i._id} className="py-2.5 flex items-center gap-3">
                <span className="flex-1 font-semibold">{i.email}</span>
                <span className="text-xs text-ink-600">{t("until", { date: formatDate(i.expiresAt) })}</span>
                <button type="button" title={t("cancelInvite")} disabled={busy !== null}
                  onClick={() => act(i._id, () => api.schools.revokeInvite(i._id))}
                  className="p-2 rounded-lg text-ink-600 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
        <h2 className="text-lg font-extrabold px-6 pt-5 pb-3">{t("teachers", { count: active.length })}</h2>
        {members === null ? (
          <div className="h-32 animate-pulse bg-ink-50" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-semibold px-6 py-3">{t("colName")}</th>
                  <th className="text-left font-semibold px-3 py-3">{t("colRole")}</th>
                  <th className="text-left font-semibold px-3 py-3">{t("colJoinedBy")}</th>
                  <th className="text-left font-semibold px-3 py-3">{t("colSince")}</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {active.map(m => (
                  <tr key={m._id}>
                    <td className="px-6 py-3"><div className="font-semibold">{name(m)}</div><div className="text-xs text-ink-600">{m.user?.email}</div></td>
                    <td className="px-3 py-3">{m.role === "owner" ? t("owner") : t("teacher")}</td>
                    <td className="px-3 py-3 text-ink-600">{t(`joinedVia.${m.joinedVia}`)}</td>
                    <td className="px-3 py-3 text-ink-600 whitespace-nowrap">{formatDate(m.decidedAt ?? m.requestedAt)}</td>
                    <td className="px-6 py-3 text-right">
                      {m.role !== "owner" && (
                        <button type="button" disabled={busy !== null}
                          onClick={() => confirm(t("confirmRemove", { name: name(m) })) &&
                            act(m._id, () => api.schools.removeMember(m._id))}
                          className="text-sm font-semibold text-ink-600 hover:text-red-600">{t("remove")}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
