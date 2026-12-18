"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Loader2, Plus, Printer } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type Exam, type OfflineSession } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";

function NewSessionForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [exam, setExam] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [variants, setVariants] = useState(2);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const t = useTranslations("paper");

  useEffect(() => {
    api.instructor.exams.list()
      .then(res => setExams(res.data.exams.filter(e => (e.poolSize ?? e.questionCount) > 0)))
      .catch(err => setError(errMsg(err, t("loadExamsFailed"))));
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await api.offline.create({ exam, name: name.trim(), date: date || undefined, variants });
      router.push(`/admin/offline/${res.data.session._id}`);
    } catch (err) {
      setError(errMsg(err, t("createFailed")));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border-2 border-brand-200 p-6 space-y-5">
      <h2 className="font-bold text-ink-900">{t("newTitle")}</h2>
      <ErrorBanner message={error} />
      <Field label={t("exam")} hint={t("examHint")}>
        <select className={inputCls} value={exam} required
          onChange={e => {
            setExam(e.target.value);
            const picked = exams?.find(x => x._id === e.target.value);
            if (picked && !name) setName(picked.title);
          }}>
          <option value="" disabled>{exams ? t("chooseExam") : t("loading")}</option>
          {exams?.map(e => <option key={e._id} value={e._id}>{e.emoji} {t("examOption", { title: e.title, count: e.poolSize ?? e.questionCount })}</option>)}
        </select>
        {exams?.length === 0 && <span className="block text-xs text-amber-600 mt-1">{t("needExam")}</span>}
      </Field>
      <div className="grid sm:grid-cols-[1fr_180px] gap-4">
        <Field label={t("name")} hint={t("nameHint")}>
          <input className={inputCls} value={name} onChange={e => setName(e.target.value)} required maxLength={120} placeholder={t("namePlaceholder")} />
        </Field>
        <Field label={t("date")}>
          <input type="date" className={inputCls} value={date} onChange={e => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label={t("versions")} hint={t("versionsHint")}>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map(n => (
            <button key={n} type="button" onClick={() => setVariants(n)}
              className={`w-24 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors ${variants === n ? "border-brand-600 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-600 hover:border-brand-300"}`}>
              {"ABCD".slice(0, n).split("").join(" · ")}
            </button>
          ))}
        </div>
      </Field>
      <div className="flex gap-2">
        <button type="submit" disabled={saving || !exam} className={btnPrimary}>
          {saving && <Loader2 size={16} className="animate-spin" />} {t("create")}
        </button>
        <button type="button" onClick={onCancel} className={btnSecondary}>{t("cancel")}</button>
      </div>
    </form>
  );
}

export default function OfflineSessionsPage() {
  const [sessions, setSessions] = useState<OfflineSession[] | null>(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const t = useTranslations("paper");

  useEffect(() => {
    api.offline.list()
      .then(res => setSessions(res.data.sessions))
      .catch(err => setError(errMsg(err, t("loadFailed"))));
  }, [t]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">{t("title")}</h1>
          <p className="text-sm text-ink-600 mt-1">{t("lead")}</p>
        </div>
        {!creating && <button onClick={() => setCreating(true)} className={btnPrimary}><Plus size={16} /> {t("new")}</button>}
      </div>

      <ErrorBanner message={error} />
      {creating && <NewSessionForm onCancel={() => setCreating(false)} />}

      <div className="bg-white rounded-2xl border border-ink-200 divide-y divide-ink-100">
        {sessions === null && !error && <div className="h-40 animate-pulse bg-ink-50 rounded-2xl" />}
        {sessions?.length === 0 && (
          <div className="text-center py-16 text-ink-600">
            <Printer size={36} className="mx-auto mb-3 text-ink-300" />
            <p className="font-semibold text-ink-900">{t("empty")}</p>
            <p className="text-sm mt-1">{t("emptyLead")}</p>
          </div>
        )}
        {sessions?.map(s => (
          <Link key={s._id} href={`/admin/offline/${s._id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-ink-50 transition-colors">
            <span className="text-2xl">{s.examEmoji}</span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-ink-900 truncate">{s.name}</div>
              <div className="text-xs text-ink-600 truncate">
                {[s.examTitle, formatDate(s.date), t("versionsList", { list: s.versions.join(", ") })].filter(Boolean).join(" · ")}
              </div>
            </div>
            <div className="text-right text-xs text-ink-600 whitespace-nowrap">
              <div className="font-semibold text-ink-900 text-sm">{t("sheets", { count: s.sheetCount })}</div>
              {s.sheetCount > 0 && <div>{t("avgPassed", { avg: s.avgScore, passed: s.passedCount })}</div>}
            </div>
            <ChevronRight size={16} className="text-ink-300" />
          </Link>
        ))}
      </div>
    </div>
  );
}
