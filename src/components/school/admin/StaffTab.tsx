"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import { useCallback, useEffect, useState } from "react";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import type { ImageRef } from "@/lib/api";
import { contentApi, type StaffMember, type StaffProfile } from "@/lib/school-content-api";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";
import ImagePicker from "./ImagePicker";

type Form = {
  showOnSite: boolean;
  position: string;
  subject: string;
  bio: string;
  photo: (ImageRef & { upload?: string }) | null;
  photoChanged: boolean;
};

const toForm = (p: StaffProfile | null): Form => ({
  showOnSite: p?.showOnSite ?? false,
  position: p?.position ?? "",
  subject: p?.subject ?? "",
  bio: p?.bio ?? "",
  photo: p?.photo ?? null,
  photoChanged: false,
});

/** The caller's own entry on the staff page. */
function MyProfile({ onSaved }: { onSaved?: () => void }) {
  const [form, setForm] = useState<Form | null>(null);
  const [hidden, setHidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    contentApi.staff.myProfile()
      .then(res => { setForm(toForm(res.data.profile)); setHidden(!!res.data.profile?.hiddenByOwner); })
      .catch(err => setError(errMsg(err, "Failed to load your profile")));
  }, []);

  if (!form) return error ? <ErrorBanner message={error} /> : <div className="h-64 bg-white rounded-2xl border border-ink-200 animate-pulse" />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setSaved(false); setForm(f => f && { ...f, [k]: v }); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await contentApi.staff.updateMyProfile({
        showOnSite: form.showOnSite,
        position: form.position,
        subject: form.subject,
        bio: form.bio,
        ...(form.photoChanged ? { photo: form.photo?.upload ?? null } : {}),
      });
      setForm(toForm(res.data.profile));
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError(errMsg(err, "Failed to save your profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-5">
      <div>
        <h2 className="text-lg font-extrabold text-ink-900">Your profile on the staff page</h2>
        <p className="text-sm text-ink-600">Visitors of your school&apos;s site see your name with what you fill in here.</p>
      </div>
      <ErrorBanner message={error} />
      {hidden && (
        <p className="px-4 py-3 border rounded-xl text-sm bg-amber-50 border-amber-200 text-amber-800">
          The school&apos;s owner has hidden you from the staff page.
        </p>
      )}
      <label className="flex items-center gap-2 text-sm font-semibold text-ink-900 cursor-pointer w-fit">
        <input type="checkbox" checked={form.showOnSite} onChange={e => set("showOnSite", e.target.checked)} className="w-4 h-4 accent-brand-600" />
        Show me on the staff page
      </label>
      <div className="grid sm:grid-cols-[auto_1fr] gap-6">
        <ImagePicker label="Photo" value={form.photo} purpose="staff" aspect={1} maxWidth={512} round
          onChange={img => setForm(f => f && { ...f, photo: img, photoChanged: true })} onError={setError} />
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Position">
              <input className={inputCls} value={form.position} onChange={e => set("position", e.target.value)} maxLength={80} placeholder="Teacher" />
            </Field>
            <Field label="Subject">
              <input className={inputCls} value={form.subject} onChange={e => set("subject", e.target.value)} maxLength={80} placeholder="Mathematics" />
            </Field>
          </div>
          <Field label="About you (optional)">
            <textarea className={`${inputCls} min-h-24`} value={form.bio} onChange={e => set("bio", e.target.value)} maxLength={600} />
          </Field>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary} disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />} Save profile</button>
        {saved && <span className="flex items-center gap-1 text-sm text-brand-600"><Check size={15} /> Saved</span>}
      </div>
    </form>
  );
}

/** For the owner: who appears, in which order, and hiding anyone. */
function StaffList({ reloadKey }: { reloadKey: number }) {
  const [members, setMembers] = useState<StaffMember[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    contentApi.staff.list().then(res => setMembers(res.data.members)).catch(err => setError(errMsg(err, "Failed to load the staff")));
  }, []);
  useEffect(() => { load(); }, [load, reloadKey]);

  const update = async (m: StaffMember, body: { hidden?: boolean; order?: number }) => {
    setBusy(m._id);
    setError("");
    try {
      const res = await contentApi.staff.update(m._id, body);
      setMembers(list => list && list.map(x => (x._id === m._id ? res.data.member : x)));
    } catch (err) {
      setError(errMsg(err, "Failed to update"));
    } finally {
      setBusy(null);
    }
  };

  /** Moves a member one place by swapping orders; ties first get distinct numbers. */
  const move = async (index: number, by: -1 | 1) => {
    if (!members) return;
    const ordered = members.map((m, i) => ({ m, order: i }));
    const a = ordered[index], b = ordered[index + by];
    if (!b) return;
    setBusy(a.m._id);
    try {
      await Promise.all(ordered.map(({ m, order }) => {
        const next = m === a.m ? b.order : m === b.m ? a.order : order;
        return m.profile.order === next ? null : contentApi.staff.update(m._id, { order: next });
      }));
      load();
    } catch (err) {
      setError(errMsg(err, "Failed to change the order"));
    } finally {
      setBusy(null);
    }
  };

  const shown = (m: StaffMember) => m.profile.showOnSite && !m.profile.hiddenByOwner;

  return (
    <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-ink-900">Staff page</h2>
        <p className="text-sm text-ink-600">Teachers choose to appear on it. You can hide anyone and change the order.</p>
      </div>
      <ErrorBanner message={error} />
      {!members ? (
        !error && <div className="h-32 bg-ink-50 rounded-xl animate-pulse" />
      ) : (
        <ul className="divide-y divide-ink-100">
          {members.map((m, i) => (
            <li key={m._id} className={`flex flex-wrap items-center gap-3 py-3 ${busy === m._id ? "opacity-50" : ""}`}>
              {m.profile.photo
                ? <img src={m.profile.photo.smallUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                : <span aria-hidden="true" className="w-10 h-10 rounded-full bg-ink-100" />}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink-900">{m.user.firstName} {m.user.lastName}{m.role === "owner" && <span className="text-xs text-ink-600 font-normal"> · owner</span>}</p>
                <p className="text-xs text-ink-600">
                  {[m.profile.position, m.profile.subject].filter(Boolean).join(" · ") || "No details yet"} ·{" "}
                  {m.profile.hiddenByOwner ? "Hidden by you" : m.profile.showOnSite ? "Shown" : "Not shown (hasn't opted in)"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" className={btnSecondary} disabled={i === 0 || !!busy} onClick={() => move(i, -1)} aria-label={`Move ${m.user.firstName} up`}>↑</button>
                <button type="button" className={btnSecondary} disabled={i === members.length - 1 || !!busy} onClick={() => move(i, 1)} aria-label={`Move ${m.user.firstName} down`}>↓</button>
                <button type="button" className={btnSecondary} disabled={!!busy} onClick={() => update(m, { hidden: !m.profile.hiddenByOwner })}>
                  {m.profile.hiddenByOwner ? <><Eye size={15} /> Show</> : <><EyeOff size={15} /> Hide</>}
                </button>
              </div>
              <span className="sr-only">{shown(m) ? "Visible on the site" : "Not visible on the site"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Teachers edit their own entry; the owner also manages the whole page. */
export default function StaffTab({ isOwner }: { isOwner: boolean }) {
  const [reloadKey, setReloadKey] = useState(0);
  return (
    <div className="space-y-6">
      <MyProfile onSaved={() => setReloadKey(k => k + 1)} />
      {isOwner && <StaffList reloadKey={reloadKey} />}
    </div>
  );
}
