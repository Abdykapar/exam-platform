"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type Category, type CategoryInput } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { btnPrimary, ErrorBanner, errMsg, inputCls } from "@/components/admin/ui";

const EMPTY: CategoryInput = { name: "", emoji: "📚", description: "" };

function CategoryFields({ value, onChange }: { value: CategoryInput; onChange: (v: CategoryInput) => void }) {
  const t = useTranslations("adminCategories");
  return (
    <>
      <input className={`${inputCls} w-16 text-center`} value={value.emoji ?? ""} maxLength={8} aria-label={t("emoji")}
        onChange={e => onChange({ ...value, emoji: e.target.value })} />
      <input className={`${inputCls} sm:w-48`} value={value.name} placeholder={t("name")} required minLength={2} maxLength={50} aria-label={t("name")}
        onChange={e => onChange({ ...value, name: e.target.value })} />
      <input className={`${inputCls} flex-1`} value={value.description ?? ""} placeholder={t("description")} maxLength={300} aria-label={t("descriptionLabel")}
        onChange={e => onChange({ ...value, description: e.target.value })} />
    </>
  );
}

export default function AdminCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<CategoryInput>(EMPTY);
  const [editing, setEditing] = useState<{ id: string; value: CategoryInput } | null>(null);
  const [busy, setBusy] = useState(false);
  const t = useTranslations("adminCategories");

  const load = useCallback(
    () => api.categories.list()
      .then(res => setCategories(res.data.categories))
      .catch(err => setError(errMsg(err, t("loadFailed")))),
    [t],
  );

  useEffect(() => { load(); }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      setError(errMsg(err, t("actionFailed")));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const clean = (v: CategoryInput): CategoryInput => ({
    name: v.name.trim(),
    emoji: v.emoji?.trim() || "📚",
    description: v.description?.trim() ?? "",
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await run(() => api.categories.create(clean(draft)))) setDraft(EMPTY);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing && await run(() => api.categories.update(editing.id, clean(editing.value)))) setEditing(null);
  };

  const remove = (c: Category) => {
    if (!confirm(t("confirmDelete", { name: c.name }))) return;
    run(() => api.categories.remove(c._id));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">{t("title")}</h1>
        <p className="text-sm text-ink-600 mt-1">{t("lead")}</p>
      </div>

      <ErrorBanner message={error} />

      <form onSubmit={create} className="bg-white rounded-2xl border border-ink-200 p-4 flex flex-col sm:flex-row gap-2">
        <CategoryFields value={draft} onChange={setDraft} />
        <button type="submit" disabled={busy || draft.name.trim().length < 2} className={btnPrimary}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} {t("add")}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-ink-200 divide-y divide-ink-100">
        {categories === null && <div className="h-40 animate-pulse bg-ink-50 rounded-2xl" />}
        {categories?.length === 0 && <p className="text-center text-sm text-ink-600 py-12">{t("empty")}</p>}
        {categories?.map(c =>
          editing?.id === c._id ? (
            <form key={c._id} onSubmit={saveEdit} className="p-4 flex flex-col sm:flex-row gap-2 bg-brand-50/40">
              <CategoryFields value={editing.value} onChange={value => setEditing({ id: c._id, value })} />
              <div className="flex gap-1">
                <button type="submit" disabled={busy} title={t("save")} className="p-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-700"><Check size={16} /></button>
                <button type="button" onClick={() => setEditing(null)} title={t("cancel")} className="p-2.5 rounded-xl text-ink-600 hover:bg-ink-100"><X size={16} /></button>
              </div>
            </form>
          ) : (
            <div key={c._id} className="flex items-center gap-4 px-5 py-3.5">
              <span className="text-2xl w-8 text-center">{c.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-ink-900">{c.name}</div>
                {c.description && <div className="text-xs text-ink-600 truncate">{c.description}</div>}
              </div>
              <span className="text-xs text-ink-400 whitespace-nowrap">{t("published", { count: c.examCount ?? 0 })}</span>
              <div className="flex gap-1">
                <button onClick={() => setEditing({ id: c._id, value: { name: c.name, emoji: c.emoji, description: c.description } })}
                  disabled={busy} title={t("edit")} className="p-2 rounded-lg text-ink-400 hover:bg-ink-100 hover:text-brand-600"><Pencil size={15} /></button>
                {user?.role === "admin" && (
                  <button onClick={() => remove(c)} disabled={busy} title={t("delete")}
                    className="p-2 rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                )}
              </div>
            </div>
          ),
        )}
      </div>
      {user?.role !== "admin" && <p className="text-xs text-ink-400">{t("adminsOnly")}</p>}
    </div>
  );
}
