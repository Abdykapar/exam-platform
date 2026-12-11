"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Mail, RefreshCw, Trash2, UserCheck, UserX } from "lucide-react";
import { api, type JoinCode, type SchoolInvite, type SchoolMember } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";

const JOINED_VIA = { owner: "Founder", code: "Join code", invite: "Invitation" } as const;

/** "2026-12-31T…" → "2026-12-31" for <input type="date">, in local time. */
const toDateInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={btnSecondary}
      onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}>
      {done ? <Check size={15} /> : <Copy size={15} />} {done ? "Copied" : label}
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

  const load = useCallback(() => {
    Promise.all([api.schools.joinCode(), api.schools.members(), api.schools.invites()])
      .then(([c, m, i]) => { setCode(c.data.joinCode); setMembers(m.data.members); setInvites(i.data.invites); })
      .catch(err => setError(errMsg(err, "Failed to load members")));
  }, []);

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
      setError(errMsg(err, "Action failed"));
    } finally {
      setBusy(null);
    }
  };

  const saveCode = (body: Parameters<typeof api.schools.updateJoinCode>[0]) =>
    act("code", async () => setCode((await api.schools.updateJoinCode(body)).data.joinCode));

  const pending = members?.filter(m => m.status === "pending") ?? [];
  const active = members?.filter(m => m.status === "active") ?? [];
  const shareLink = code && typeof window !== "undefined" ? `${window.location.origin}/register?code=${code.code}` : "";
  const name = (m: SchoolMember) => (m.user ? `${m.user.firstName} ${m.user.lastName}` : "Deleted user");

  return (
    <div className="space-y-6">
      <ErrorBanner message={error} />
      {notice && <p className="px-4 py-3 bg-brand-50 border border-brand-100 rounded-xl text-sm text-brand-700 font-medium">{notice}</p>}

      <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold">Join code</h2>
          <p className="text-sm text-ink-600">
            Teachers enter this code when they sign up, or later on their dashboard. You approve each request below.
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
              <CopyButton text={code.code} label="Copy code" />
              <CopyButton text={shareLink} label="Copy sign-up link" />
              <button type="button" className={btnSecondary} disabled={busy !== null}
                onClick={() => confirm("Make a new code? The current code stops working. Teachers who already joined stay.") &&
                  act("code", async () => setCode((await api.schools.regenerateJoinCode()).data.joinCode))}>
                <RefreshCw size={15} /> New code
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 items-start">
              <label className="flex items-center gap-2 text-sm text-ink-900 cursor-pointer sm:mt-8">
                <input type="checkbox" checked={code.enabled} disabled={busy !== null} onChange={e => saveCode({ enabled: e.target.checked })}
                  className="w-4 h-4 rounded accent-brand-600" />
                Code is active
              </label>
              <Field label="Expires on" hint="Empty = never">
                <input type="date" className={inputCls} value={toDateInput(code.expiresAt)} disabled={busy !== null}
                  onChange={e => saveCode({ expiresAt: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null })} />
              </Field>
              <Field label="Maximum uses" hint={`Used ${code.uses} time${code.uses === 1 ? "" : "s"}. 0 = unlimited.`}>
                <input type="number" min={0} max={1000} className={inputCls} defaultValue={code.maxUses} key={code.maxUses} disabled={busy !== null}
                  onBlur={e => Number(e.target.value) !== code.maxUses && saveCode({ maxUses: Number(e.target.value) || 0 })} />
              </Field>
            </div>
          </>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-3">
        <h2 className="text-lg font-extrabold">Requests to join {pending.length > 0 && <span className="text-brand-600">({pending.length})</span>}</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-ink-600">No requests waiting.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {pending.map(m => (
              <li key={m._id} className="py-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-48">
                  <div className="font-semibold">{name(m)}</div>
                  <div className="text-xs text-ink-600">{m.user?.email} · asked {formatDate(m.requestedAt)}</div>
                </div>
                <button type="button" className={btnPrimary} disabled={busy !== null}
                  onClick={() => act(m._id, () => api.schools.approve(m._id), `${name(m)} joined your school.`)}>
                  {busy === m._id ? <Loader2 size={15} className="animate-spin" /> : <UserCheck size={15} />} Approve
                </button>
                <button type="button" className={btnSecondary} disabled={busy !== null}
                  onClick={() => act(m._id, () => api.schools.reject(m._id))}>
                  <UserX size={15} /> Reject
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold">Invite by email</h2>
          <p className="text-sm text-ink-600">The teacher gets a link that adds them right away, without approval. Links work for 7 days.</p>
        </div>
        <form className="flex flex-wrap gap-2"
          onSubmit={e => {
            e.preventDefault();
            const email = inviteEmail.trim();
            act("invite", async () => { await api.schools.invite(email); setInviteEmail(""); }, `Invitation sent to ${email}.`);
          }}>
          <input type="email" required className={`${inputCls} flex-1 min-w-56`} placeholder="teacher@example.com"
            value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy !== null}>
            {busy === "invite" ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />} Send invitation
          </button>
        </form>
        {invites.length > 0 && (
          <ul className="divide-y divide-ink-100 text-sm">
            {invites.map(i => (
              <li key={i._id} className="py-2.5 flex items-center gap-3">
                <span className="flex-1 font-semibold">{i.email}</span>
                <span className="text-xs text-ink-600">until {formatDate(i.expiresAt)}</span>
                <button type="button" title="Cancel invitation" disabled={busy !== null}
                  onClick={() => act(i._id, () => api.schools.revokeInvite(i._id))}
                  className="p-2 rounded-lg text-ink-600 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
        <h2 className="text-lg font-extrabold px-6 pt-5 pb-3">Teachers ({active.length})</h2>
        {members === null ? (
          <div className="h-32 animate-pulse bg-ink-50" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-semibold px-6 py-3">Name</th>
                  <th className="text-left font-semibold px-3 py-3">Role</th>
                  <th className="text-left font-semibold px-3 py-3">Joined by</th>
                  <th className="text-left font-semibold px-3 py-3">Since</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {active.map(m => (
                  <tr key={m._id}>
                    <td className="px-6 py-3"><div className="font-semibold">{name(m)}</div><div className="text-xs text-ink-600">{m.user?.email}</div></td>
                    <td className="px-3 py-3">{m.role === "owner" ? "Owner" : "Teacher"}</td>
                    <td className="px-3 py-3 text-ink-600">{JOINED_VIA[m.joinedVia]}</td>
                    <td className="px-3 py-3 text-ink-600 whitespace-nowrap">{formatDate(m.decidedAt ?? m.requestedAt)}</td>
                    <td className="px-6 py-3 text-right">
                      {m.role !== "owner" && (
                        <button type="button" disabled={busy !== null}
                          onClick={() => confirm(`Remove ${name(m)} from the school? Exams they made for the school stay with the school.`) &&
                            act(m._id, () => api.schools.removeMember(m._id))}
                          className="text-sm font-semibold text-ink-600 hover:text-red-600">Remove</button>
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
