"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { api, DEFAULT_PROCTORING, SHOW_ANSWERS_LABELS, type Category, type Difficulty, type ExamInput, type ExamOwner, type InstructorExam, type School, type ShowAnswers } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { btnPrimary, ErrorBanner, errMsg, Field, inputCls } from "./ui";

const DIFFICULTIES: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];

/** ISO → value for <input type="datetime-local"> (local time, no seconds). */
function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

interface FormState {
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  duration: string;
  passingScore: string;
  emoji: string;
  tags: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  useQuestionBank: boolean;
  questionsPerAttempt: string;
  maxAttempts: string;
  perQuestionTiming: boolean;
  accessPassword: string;
  proctoringEnabled: boolean;
  maxViolations: string;
  requireFullscreen: boolean;
  startsAt: string;
  endsAt: string;
  showScore: boolean;
  showAnswers: ShowAnswers;
  /** Empty until we know whether the user belongs to a school. */
  owner: ExamOwner | "";
  showOnProfile: boolean;
}

/** Converts a loaded exam (whose category may be populated) into form input. */
export function toExamInput(exam: InstructorExam): ExamInput {
  return {
    title: exam.title,
    description: exam.description,
    category: typeof exam.category === "object" ? exam.category._id : exam.category,
    difficulty: exam.difficulty,
    duration: exam.duration,
    passingScore: exam.passingScore,
    emoji: exam.emoji,
    tags: exam.tags,
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
    questionsPerAttempt: exam.questionsPerAttempt ?? 0,
    maxAttempts: exam.maxAttempts,
    perQuestionTiming: exam.perQuestionTiming ?? false,
    accessPassword: exam.accessPassword ?? "",
    proctoring: exam.proctoring ?? DEFAULT_PROCTORING,
    startsAt: exam.startsAt ?? null,
    endsAt: exam.endsAt ?? null,
    showScore: exam.showScore ?? true,
    showAnswers: exam.showAnswers ?? "after_submit",
    owner: exam.school ? "school" : "personal",
    showOnProfile: exam.showOnProfile ?? false,
  };
}

const toState = (e?: ExamInput): FormState => ({
  title: e?.title ?? "",
  description: e?.description ?? "",
  category: e?.category ?? "",
  difficulty: e?.difficulty ?? "Beginner",
  duration: String(e?.duration ?? 30),
  passingScore: String(e?.passingScore ?? 70),
  emoji: e?.emoji ?? "📝",
  tags: (e?.tags ?? []).join(", "),
  shuffleQuestions: e?.shuffleQuestions ?? false,
  shuffleOptions: e?.shuffleOptions ?? false,
  useQuestionBank: (e?.questionsPerAttempt ?? 0) > 0,
  questionsPerAttempt: String(e?.questionsPerAttempt || 20),
  maxAttempts: String(e?.maxAttempts ?? 0),
  perQuestionTiming: e?.perQuestionTiming ?? false,
  accessPassword: e?.accessPassword ?? "",
  proctoringEnabled: e?.proctoring?.enabled ?? DEFAULT_PROCTORING.enabled,
  maxViolations: String(e?.proctoring?.maxViolations ?? DEFAULT_PROCTORING.maxViolations),
  requireFullscreen: e?.proctoring?.requireFullscreen ?? DEFAULT_PROCTORING.requireFullscreen,
  startsAt: toLocalInput(e?.startsAt),
  endsAt: toLocalInput(e?.endsAt),
  showScore: e?.showScore ?? true,
  showAnswers: e?.showAnswers ?? "after_submit",
  owner: e?.owner ?? "",
  showOnProfile: e?.showOnProfile ?? false,
});

export default function ExamForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: ExamInput;
  submitLabel: string;
  onSubmit: (input: ExamInput) => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(() => toState(initial));
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { user } = useAuth();
  const [school, setSchool] = useState<School | null>(null);
  /** Was a school exam when loaded: it can't be made personal. */
  const lockedToSchool = initial?.owner === "school";

  useEffect(() => {
    if (!user?.school) return;
    api.schools.mine()
      .then(res => {
        setSchool(res.data.school);
        // New exams belong to the school by default
        if (res.data.school) setForm(f => (f.owner ? f : { ...f, owner: "school" }));
      })
      .catch(() => undefined);
  }, [user?.school]);

  useEffect(() => {
    api.categories.list()
      .then(res => setCategories(res.data.categories))
      .catch(err => setError(errMsg(err, "Failed to load categories")));
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setSaved(false);
    setForm(f => ({ ...f, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.startsAt && form.endsAt && new Date(form.endsAt) <= new Date(form.startsAt)) {
      return setError("The end date must be after the start date.");
    }
    if (form.showAnswers === "after_end" && !form.endsAt) {
      return setError("Set an end date to show answers after the exam ends.");
    }
    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        difficulty: form.difficulty,
        duration: Number(form.duration),
        passingScore: Number(form.passingScore),
        emoji: form.emoji.trim() || "📝",
        tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
        shuffleQuestions: form.shuffleQuestions,
        shuffleOptions: form.shuffleOptions,
        questionsPerAttempt: form.useQuestionBank ? Number(form.questionsPerAttempt) : 0,
        maxAttempts: Number(form.maxAttempts),
        perQuestionTiming: form.perQuestionTiming,
        accessPassword: form.accessPassword.trim(),
        proctoring: {
          enabled: form.proctoringEnabled,
          maxViolations: Number(form.maxViolations),
          requireFullscreen: form.requireFullscreen,
        },
        startsAt: fromLocalInput(form.startsAt),
        endsAt: fromLocalInput(form.endsAt),
        showScore: form.showScore,
        showAnswers: form.showAnswers,
        // Only sent when there is a choice to make
        ...(school && form.owner ? { owner: form.owner } : {}),
        ...((school || lockedToSchool) && form.owner === "school" ? { showOnProfile: form.showOnProfile } : {}),
      });
      setSaved(true);
    } catch (err) {
      setError(errMsg(err, "Failed to save exam"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-5">
      <ErrorBanner message={error} />

      <div className="grid sm:grid-cols-[1fr_90px] gap-4">
        <Field label="Title">
          <input className={inputCls} value={form.title} onChange={e => set("title", e.target.value)}
            required minLength={3} maxLength={120} placeholder="e.g. Algebra Fundamentals" />
        </Field>
        <Field label="Emoji">
          <input className={`${inputCls} text-center`} value={form.emoji} onChange={e => set("emoji", e.target.value)} maxLength={8} />
        </Field>
      </div>

      <Field label="Description">
        <textarea className={`${inputCls} min-h-24`} value={form.description} onChange={e => set("description", e.target.value)}
          maxLength={2000} placeholder="What does this exam cover, and who is it for?" />
      </Field>

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Category">
          <select className={inputCls} value={form.category} onChange={e => set("category", e.target.value)} required>
            <option value="" disabled>{categories ? "Choose a category" : "Loading…"}</option>
            {categories?.map(c => <option key={c._id} value={c._id}>{c.emoji} {c.name}</option>)}
          </select>
          {categories?.length === 0 && (
            <span className="block text-xs text-amber-600 mt-1">
              No categories yet. <Link href="/admin/categories" className="font-semibold underline">Create one first</Link>.
            </span>
          )}
        </Field>
        <Field label="Difficulty">
          <select className={inputCls} value={form.difficulty} onChange={e => set("difficulty", e.target.value as Difficulty)}>
            {DIFFICULTIES.map(d => <option key={d}>{d}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Duration (minutes)" hint={form.perQuestionTiming ? "Sum of the question times" : undefined}>
          <input type="number" className={`${inputCls} disabled:bg-ink-50 disabled:text-ink-400`} value={form.duration}
            onChange={e => set("duration", e.target.value)} required min={1} max={600} disabled={form.perQuestionTiming} />
        </Field>
        <Field label="Passing score (%)">
          <input type="number" className={inputCls} value={form.passingScore} onChange={e => set("passingScore", e.target.value)} required min={0} max={100} />
        </Field>
        <Field label="Max attempts" hint="0 = unlimited">
          <input type="number" className={inputCls} value={form.maxAttempts} onChange={e => set("maxAttempts", e.target.value)} required min={0} max={100} />
        </Field>
      </div>

      <label className="flex items-start gap-2 text-sm text-ink-900 cursor-pointer">
        <input type="checkbox" checked={form.maxAttempts === "1"} onChange={e => set("maxAttempts", e.target.checked ? "1" : "0")}
          className="w-4 h-4 mt-0.5 rounded accent-brand-600" />
        <span>
          Only one attempt per student
          <span className="block text-xs text-ink-400">
            Students can&apos;t retake the exam. Guests who join again with the same name count as the same student.
          </span>
        </span>
      </label>

      <Field label="Topics / tags" hint="Comma-separated. Shown as “Topics Covered” on the exam page.">
        <input className={inputCls} value={form.tags} onChange={e => set("tags", e.target.value)} placeholder="Equations, Fractions, Powers" />
      </Field>

      <div className="flex flex-wrap gap-6">
        {([
          ["shuffleQuestions", "Shuffle question order"],
          ["shuffleOptions", "Shuffle answer options"],
        ] as const).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm text-ink-900 cursor-pointer">
            <input type="checkbox" checked={form[key]} onChange={e => set(key, e.target.checked)}
              className="w-4 h-4 rounded accent-brand-600" />
            {label}
          </label>
        ))}
      </div>

      <div className="space-y-2">
        <label className="flex items-start gap-2 text-sm text-ink-900 cursor-pointer">
          <input type="checkbox" checked={form.useQuestionBank} onChange={e => set("useQuestionBank", e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded accent-brand-600" />
          <span>
            Random questions from a question bank
            <span className="block text-xs text-ink-400">
              Each student gets a different random set of questions from this exam. For example, write 50 questions and give each student 20.
            </span>
          </span>
        </label>
        {form.useQuestionBank && (
          <div className="pl-6 max-w-56">
            <Field label="Questions per student">
              <input type="number" className={inputCls} value={form.questionsPerAttempt}
                onChange={e => set("questionsPerAttempt", e.target.value)} required min={1} max={1000} />
            </Field>
          </div>
        )}
      </div>

      <label className="flex items-start gap-2 text-sm text-ink-900 cursor-pointer">
        <input type="checkbox" checked={form.perQuestionTiming} onChange={e => set("perQuestionTiming", e.target.checked)}
          className="w-4 h-4 mt-0.5 rounded accent-brand-600" />
        <span>
          Time limit per question
          <span className="block text-xs text-ink-400">
            Students see one question at a time with its own countdown, and can&apos;t go back. Set each question&apos;s time on the Questions tab.
          </span>
        </span>
      </label>

      <fieldset className="border border-ink-200 rounded-xl p-4 space-y-3">
        <legend className="px-1 text-sm font-semibold text-ink-900">Schedule</legend>
        <div className="grid sm:grid-cols-2 gap-4">
          {([
            ["startsAt", "Opens", "Students can't start before this. Empty = open right away."],
            ["endsAt", "Closes", "No new attempts after this, and unfinished attempts are submitted at this time. Empty = never closes."],
          ] as const).map(([key, label, hint]) => (
            <Field key={key} label={label} hint={hint}>
              <div className="flex gap-2">
                <input type="datetime-local" className={inputCls} value={form[key]} onChange={e => set(key, e.target.value)} />
                {form[key] && (
                  <button type="button" onClick={() => set(key, "")} className="text-xs font-semibold text-ink-600 hover:text-red-600 px-2">
                    Clear
                  </button>
                )}
              </div>
            </Field>
          ))}
        </div>
      </fieldset>

      <fieldset className="border border-ink-200 rounded-xl p-4 space-y-4">
        <legend className="px-1 text-sm font-semibold text-ink-900">What students see after the exam</legend>
        <label className="flex items-start gap-2 text-sm text-ink-900 cursor-pointer">
          <input type="checkbox" checked={form.showScore} onChange={e => set("showScore", e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded accent-brand-600" />
          <span>
            Show their score
            <span className="block text-xs text-ink-400">Score, number correct and pass/fail. You always see the results.</span>
          </span>
        </label>
        <Field label="Show the correct answers"
          hint={form.showAnswers === "after_end" && !form.endsAt
            ? "Set a closing date above to use this."
            : "Students always see their own answers. You can change this later, for exams already taken too."}>
          <select className={inputCls} value={form.showAnswers} onChange={e => set("showAnswers", e.target.value as ShowAnswers)}>
            {(Object.keys(SHOW_ANSWERS_LABELS) as ShowAnswers[]).map(k => <option key={k} value={k}>{SHOW_ANSWERS_LABELS[k]}</option>)}
          </select>
        </Field>
      </fieldset>

      {(school || lockedToSchool) && (
        <fieldset className="border border-ink-200 rounded-xl p-4 space-y-3">
          <legend className="px-1 text-sm font-semibold text-ink-900">School</legend>
          {school && (
            <Field label="Owner"
              hint={lockedToSchool
                ? "School exams stay with the school, also if you leave it."
                : "School exams stay with the school if you leave it, and the school owner can edit them. Personal exams are only yours."}>
              <select className={`${inputCls} disabled:bg-ink-50 disabled:text-ink-400`} value={form.owner || "school"} disabled={lockedToSchool}
                onChange={e => set("owner", e.target.value as ExamOwner)}>
                <option value="school">{school.emoji} {school.name}</option>
                <option value="personal">Personal (only me)</option>
              </select>
            </Field>
          )}
          {form.owner === "school" && (
            <label className="flex items-start gap-2 text-sm text-ink-900 cursor-pointer">
              <input type="checkbox" checked={form.showOnProfile} onChange={e => set("showOnProfile", e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded accent-brand-600" />
              <span>
                Show on the school&apos;s page
                <span className="block text-xs text-ink-400">Listed on the school&apos;s public site once the exam is published.</span>
              </span>
            </label>
          )}
        </fieldset>
      )}

      <fieldset className="border border-ink-200 rounded-xl p-4 space-y-3">
        <legend className="px-1 text-sm font-semibold text-ink-900">Access</legend>
        <Field label="Exam password (optional)"
          hint="With a password, the exam is hidden from the catalog. Share the link; students enter their name and this password, no account needed.">
          <input className={inputCls} value={form.accessPassword} onChange={e => set("accessPassword", e.target.value)}
            maxLength={64} placeholder="Leave empty for a public exam" autoComplete="off" />
        </Field>
      </fieldset>

      <fieldset className="border border-ink-200 rounded-xl p-4 space-y-4">
        <legend className="px-1 text-sm font-semibold text-ink-900">Proctoring</legend>
        <label className="flex items-start gap-2 text-sm text-ink-900 cursor-pointer">
          <input type="checkbox" checked={form.proctoringEnabled} onChange={e => set("proctoringEnabled", e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded accent-brand-600" />
          <span>
            Exam mode (anti-cheating)
            <span className="block text-xs text-ink-400">
              Detects tab switching, leaving the window, extra monitors and copy/paste. Logs every event, and submits automatically after too many violations.
            </span>
          </span>
        </label>
        {form.proctoringEnabled && (
          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <Field label="Violations before auto-submit">
              <input type="number" className={inputCls} value={form.maxViolations} onChange={e => set("maxViolations", e.target.value)} required min={1} max={20} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-900 cursor-pointer sm:mt-8">
              <input type="checkbox" checked={form.requireFullscreen} onChange={e => set("requireFullscreen", e.target.checked)}
                className="w-4 h-4 rounded accent-brand-600" />
              Require fullscreen
            </label>
          </div>
        )}
      </fieldset>

      <div className="flex items-center gap-3 pt-2">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving && <Loader2 size={16} className="animate-spin" />} {submitLabel}
        </button>
        {saved && <span className="flex items-center gap-1 text-sm text-brand-600"><Check size={15} /> Saved</span>}
      </div>
    </form>
  );
}
