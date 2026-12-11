"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ExternalLink, Loader2, School as SchoolIcon, X } from "lucide-react";
import { api, type MySchool } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { APP_DOMAIN, schoolUrl } from "@/lib/site";
import { useFriendlyError } from "@/components/site/States";
import { suggestSubdomain, useSubdomainCheck } from "./useSubdomainCheck";

/** Dashboard card: the user's school, their pending join request, or ways to join or create one. */
export default function SchoolCard() {
  const t = useTranslations("schoolCard");
  const friendly = useFriendlyError();
  const { user, refreshSession, setSession } = useAuth();
  const [mine, setMine] = useState<MySchool | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", subdomain: "", city: "" });
  const [subEdited, setSubEdited] = useState(false);
  const sub = useSubdomainCheck(form.subdomain.trim().toLowerCase(), creating);

  const load = useCallback(() => {
    api.schools.mine()
      .then(res => setMine(res.data))
      .catch(err => setError(friendly(err)));
  }, [friendly]);

  useEffect(() => { load(); }, [load]);

  // Approved since the last visit: the user's role may have changed (student → teacher)
  useEffect(() => {
    if (mine?.membership && user && !user.school) void refreshSession().catch(() => undefined);
  }, [mine, user, refreshSession]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      load();
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  if (!user || user.isGuest) return null;

  const errorBox = error && (
    <p role="alert" className="px-3 py-2 bg-[#FDECE4] rounded-lg text-sm text-[#9A3412] font-semibold">{error}</p>
  );

  if (!mine) {
    return error
      ? <section className="card rounded-[20px] p-5">{errorBox}</section>
      : <section className="card rounded-[20px] h-28 animate-pulse" aria-hidden="true" />;
  }

  const { school, membership, pendingRequest } = mine;

  if (school && membership) {
    const isOwner = membership.role === "owner";
    return (
      <section className="card rounded-[20px] p-5 flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="w-12 h-12 rounded-xl bg-ink-50 border border-ink-200 inline-flex items-center justify-center text-2xl">{school.emoji}</span>
        <div className="flex-1 min-w-48">
          <h2 className="text-lg font-extrabold">{school.name}</h2>
          <p className="text-[13px] font-semibold text-ink-600">
            {isOwner ? t("owner") : t("teacher")}
            {school.status === "pending" && <> · <span className="text-amber-700">{t("pendingReview")}</span></>}
            {school.status === "suspended" && <> · <span className="text-[#9A3412]">{t("suspended")}</span></>}
          </p>
          {errorBox}
        </div>
        <div className="flex flex-wrap gap-2">
          {school.status === "active" && (
            <a href={schoolUrl(school.subdomain)} className="btn-secondary min-h-11"><ExternalLink size={15} aria-hidden="true" /> {t("openSite")}</a>
          )}
          <Link href="/admin/school" className="btn-primary min-h-11">{isOwner ? t("manage") : t("schoolExams")}</Link>
          {!isOwner && (
            <button type="button" disabled={busy} className="btn-secondary min-h-11"
              onClick={() => confirm(t("leaveConfirm", { name: school.name })) &&
                run(async () => { await api.schools.leave(); await refreshSession(); })}>
              {t("leave")}
            </button>
          )}
        </div>
      </section>
    );
  }

  if (pendingRequest) {
    return (
      <section className="card rounded-[20px] p-5 flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="w-12 h-12 rounded-xl bg-ink-50 border border-ink-200 inline-flex items-center justify-center text-2xl">{pendingRequest.school.emoji}</span>
        <div className="flex-1 min-w-48">
          <h2 className="text-lg font-extrabold">{pendingRequest.school.name}</h2>
          <p className="text-[13px] font-semibold text-amber-700">{t("requestPending")}</p>
          {errorBox}
        </div>
        <button type="button" disabled={busy} className="btn-secondary min-h-11" onClick={() => run(() => api.schools.cancelJoin())}>
          {t("cancelRequest")}
        </button>
      </section>
    );
  }

  const createSchool = () => run(async () => {
    const res = await api.schools.create({ name: form.name.trim(), subdomain: form.subdomain.trim().toLowerCase(), city: form.city.trim() || undefined });
    setSession(res.token, res.data.user);
    setCreating(false);
  });

  return (
    <section className="card rounded-[20px] p-5 flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <SchoolIcon size={22} aria-hidden="true" className="text-brand-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-lg font-extrabold">{t("title")}</h2>
          <p className="text-[13px] font-semibold text-ink-600">{t("lead")}</p>
        </div>
      </div>
      {errorBox}
      {!creating ? (
        <>
          <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (code.trim()) run(() => api.schools.join(code.trim())); }}>
            <label className="sr-only-b" htmlFor="join-code">{t("codeLabel")}</label>
            <input id="join-code" value={code} onChange={e => setCode(e.target.value)} placeholder="7KQ4M-XW2P" maxLength={20}
              autoCapitalize="characters" spellCheck={false} className="input min-h-11 flex-1 min-w-40 font-mono tracking-wider" />
            <button type="submit" disabled={busy || !code.trim()} className="btn-primary min-h-11">
              {busy && <Loader2 size={15} className="animate-spin" />} {t("join")}
            </button>
          </form>
          <p className="text-[13px] font-semibold text-ink-600">
            {t("orCreate")}{" "}
            <button type="button" onClick={() => setCreating(true)} className="text-brand-600 font-bold hover:text-brand-700 cursor-pointer">{t("createLink")}</button>
          </p>
        </>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={e => { e.preventDefault(); createSchool(); }}>
          <label className="flex flex-col gap-1.5 text-[13px] font-bold text-ink-600">{t("schoolName")}
            <input value={form.name} required minLength={2} maxLength={120} className="input min-h-11"
              onChange={e => { const name = e.target.value; setForm(f => ({ ...f, name, subdomain: subEdited ? f.subdomain : suggestSubdomain(name) })); }} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-bold text-ink-600">{t("subdomain")}
            <span className="flex">
              <input value={form.subdomain} required minLength={3} maxLength={31} spellCheck={false} autoCapitalize="none"
                onChange={e => { setSubEdited(true); setForm(f => ({ ...f, subdomain: e.target.value })); }}
                className="input min-h-11 rounded-r-none flex-1 min-w-0" />
              <span className="inline-flex items-center px-3 rounded-r-[10px] border border-l-0 border-ink-300 text-sm text-ink-600">.{APP_DOMAIN}</span>
            </span>
            <span aria-live="polite" className="min-h-5 text-xs font-semibold">
              {sub.checking ? <span className="text-ink-600">{t("checking")}</span>
                : sub.result?.available ? <span className="inline-flex items-center gap-1 text-brand-700"><Check size={12} />{t("available")}</span>
                : sub.result ? <span className="inline-flex items-center gap-1 text-[#9A3412]"><X size={12} />{sub.result.message}</span>
                : null}
            </span>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-bold text-ink-600">{t("city")}
            <input value={form.city} maxLength={80} className="input min-h-11" onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
          </label>
          <p className="text-xs font-semibold text-ink-600">{t("reviewNote")}</p>
          <div className="flex gap-2">
            <button type="submit" disabled={busy || (!!sub.result && !sub.result.available)} className="btn-primary min-h-11">
              {busy && <Loader2 size={15} className="animate-spin" />} {t("create")}
            </button>
            <button type="button" onClick={() => setCreating(false)} className="btn-secondary min-h-11">{t("back")}</button>
          </div>
        </form>
      )}
    </section>
  );
}
