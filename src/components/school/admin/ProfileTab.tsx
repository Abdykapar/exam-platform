"use client";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type School, type SchoolUpdate } from "@/lib/api";
import { btnPrimary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";
import ImagesSection from "./ImagesSection";
import TemplatePicker from "./TemplatePicker";
import { templateOf } from "@/components/school/site/theme";

/** Brand names stay as they are; "website" is translated. */
const SOCIALS = [
  ["website", null, "lyceum12.kg"],
  ["instagram", "Instagram", "@lyceum12"],
  ["telegram", "Telegram", "@lyceum12"],
  ["facebook", "Facebook", "lyceum12"],
] as const;

/** The owner edits what the public page shows. The address (subdomain) can't change. */
export default function ProfileTab({ school, onSaved }: { school: School; onSaved: (s: School) => void }) {
  const [form, setForm] = useState<Required<SchoolUpdate>>({
    name: school.name,
    description: school.description,
    city: school.city,
    address: school.address,
    phone: school.phone,
    email: school.email,
    socials: { ...school.socials },
    emoji: school.emoji,
    primaryColor: school.primaryColor,
    template: templateOf(school),
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const t = useTranslations("schoolAdmin.profile");
  const tc = useTranslations("schoolAdmin.common");

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setSaved(false);
    setForm(f => ({ ...f, [key]: value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await api.schools.update({ ...form, name: form.name.trim(), email: form.email.trim() });
      onSaved(res.data.school);
      setSaved(true);
    } catch (err) {
      setError(errMsg(err, t("saveFailed")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <ImagesSection school={school} onSaved={onSaved} />
      <form onSubmit={submit} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-5">
        <ErrorBanner message={error} />
        <div className="grid sm:grid-cols-[1fr_90px_90px] gap-4">
          <Field label={t("schoolName")}>
            <input className={inputCls} value={form.name} onChange={e => set("name", e.target.value)} required minLength={2} maxLength={120} />
          </Field>
          <Field label={t("emoji")} hint={t("emojiHint")}>
            <input className={`${inputCls} text-center`} value={form.emoji} onChange={e => set("emoji", e.target.value)} required maxLength={8} />
          </Field>
          <Field label={t("colour")}>
            <input type="color" className={`${inputCls} p-1 h-[42px] cursor-pointer`} value={form.primaryColor}
              onChange={e => set("primaryColor", e.target.value)} />
          </Field>
        </div>
        <TemplatePicker value={form.template} color={form.primaryColor} onChange={v => set("template", v)} />
        <Field label={t("about")} hint={t("aboutHint")}>
          <textarea className={`${inputCls} min-h-32`} value={form.description} onChange={e => set("description", e.target.value)} maxLength={2000} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t("city")}>
            <input className={inputCls} value={form.city} onChange={e => set("city", e.target.value)} maxLength={80} />
          </Field>
          <Field label={t("address")}>
            <input className={inputCls} value={form.address} onChange={e => set("address", e.target.value)} maxLength={200} />
          </Field>
          <Field label={t("phone")}>
            <input type="tel" className={inputCls} value={form.phone} onChange={e => set("phone", e.target.value)} maxLength={40} />
          </Field>
          <Field label={t("email")}>
            <input type="email" className={inputCls} value={form.email} onChange={e => set("email", e.target.value)} maxLength={120} />
          </Field>
        </div>
        <fieldset className="border border-ink-200 rounded-xl p-4">
          <legend className="px-1 text-sm font-semibold text-ink-900">{t("links")}</legend>
          <div className="grid sm:grid-cols-2 gap-4">
            {SOCIALS.map(([key, label, placeholder]) => (
              <Field key={key} label={label ?? t("website")}>
                <input className={inputCls} value={form.socials[key] ?? ""} placeholder={placeholder} maxLength={200}
                  onChange={e => set("socials", { ...form.socials, [key]: e.target.value })} />
              </Field>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving && <Loader2 size={16} className="animate-spin" />} {tc("saveProfile")}
          </button>
          {saved && <span className="flex items-center gap-1 text-sm text-brand-600"><Check size={15} /> {tc("saved")}</span>}
        </div>
      </form>
    </div>
  );
}
