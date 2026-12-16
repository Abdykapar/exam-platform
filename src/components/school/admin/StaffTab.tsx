"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import { useCallback, useEffect, useState } from "react";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("schoolAdmin.staff");
  const tc = useTranslations("schoolAdmin.common");

  useEffect(() => {
    contentApi.staff.myProfile()
      .then(res => { setForm(toForm(res.data.profile)); setHidden(!!res.data.profile?.hiddenByOwner); })
      .catch(err => setError(errMsg(err, t("loadFailed"))));
  }, [t]);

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
      setError(errMsg(err, t("saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-5">
      <div>
        <h2 className="text-lg font-extrabold text-ink-900">{t("title")}</h2>
        <p className="text-sm text-ink-600">{t("lead")}</p>
      </div>
      <ErrorBanner message={error} />
      {hidden && (
        <p className="px-4 py-3 border rounded-xl text-sm bg-amber-50 border-amber-200 text-amber-800">
          {t("hidden")}
        </p>
      )}
      <label className="flex items-center gap-2 text-sm font-semibold text-ink-900 cursor-pointer w-fit">
        <input type="checkbox" checked={form.showOnSite} onChange={e => set("showOnSite", e.target.checked)} className="w-4 h-4 accent-brand-600" />
        {t("showMe")}
      </label>
      <div className="grid sm:grid-cols-[auto_1fr] gap-6">
        <ImagePicker label={t("photo")} value={form.photo} purpose="staff" aspect={1} maxWidth={512} round
          onChange={img => setForm(f => f && { ...f, photo: img, photoChanged: true })} onError={setError} />
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t("position")}>
              <input className={inputCls} value={form.position} onChange={e => set("position", e.target.value)} maxLength={80} placeholder={t("positionPlaceholder")} />
            </Field>
            <Field label={t("subject")}>
              <input className={inputCls} value={form.subject} onChange={e => set("subject", e.target.value)} maxLength={80} placeholder={t("subjectPlaceholder")} />
            </Field>
          </div>
          <Field label={t("about")}>
            <textarea className={`${inputCls} min-h-24`} value={form.bio} onChange={e => set("bio", e.target.value)} maxLength={600} />
          </Field>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary} disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />} {tc("saveProfile")}</button>
        {saved && <span className="flex items-center gap-1 text-sm text-brand-600"><Check size={15} /> {tc("saved")}</span>}
      </div>
    </form>
  );
}

/** For the owner: who appears, in which order, and hiding anyone. */
function StaffList({ reloadKey }: { reloadKey: number }) {
  const [members, setMembers] = useState<StaffMember[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const t = useTranslations("schoolAdmin.staff");
  const tc = useTranslations("schoolAdmin.common");

  const load = useCallback(() => {
    contentApi.staff.list().then(res => setMembers(res.data.members)).catch(err => setError(errMsg(err, t("listLoadFailed"))));
  }, [t]);
  useEffect(() => { load(); }, [load, reloadKey]);

  const update = async (m: StaffMember, body: { hidden?: boolean; order?: number }) => {
    setBusy(m._id);
    setError("");
    try {
      const res = await contentApi.staff.update(m._id, body);
      setMembers(list => list && list.map(x => (x._id === m._id ? res.data.member : x)));
    } catch (err) {
      setError(errMsg(err, t("updateFailed")));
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
      setError(errMsg(err, tc("orderFailed")));
    } finally {
      setBusy(null);
    }
  };

  const shown = (m: StaffMember) => m.profile.showOnSite && !m.profile.hiddenByOwner;

  return (
    <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-ink-900">{t("listTitle")}</h2>
        <p className="text-sm text-ink-600">{t("listLead")}</p>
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
                <p className="font-semibold text-ink-900">{m.user.firstName} {m.user.lastName}{m.role === "owner" && <span className="text-xs text-ink-600 font-normal"> · {t("owner")}</span>}</p>
                <p className="text-xs text-ink-600">
                  {[m.profile.position, m.profile.subject].filter(Boolean).join(" · ") || t("noDetails")} ·{" "}
                  {m.profile.hiddenByOwner ? t("hiddenByYou") : m.profile.showOnSite ? t("shown") : t("notShown")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" className={btnSecondary} disabled={i === 0 || !!busy} onClick={() => move(i, -1)} aria-label={t("moveUp", { name: m.user.firstName })}>↑</button>
                <button type="button" className={btnSecondary} disabled={i === members.length - 1 || !!busy} onClick={() => move(i, 1)} aria-label={t("moveDown", { name: m.user.firstName })}>↓</button>
                <button type="button" className={btnSecondary} disabled={!!busy} onClick={() => update(m, { hidden: !m.profile.hiddenByOwner })}>
                  {m.profile.hiddenByOwner ? <><Eye size={15} /> {t("show")}</> : <><EyeOff size={15} /> {t("hide")}</>}
                </button>
              </div>
              <span className="sr-only">{shown(m) ? t("visible") : t("notVisible")}</span>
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
