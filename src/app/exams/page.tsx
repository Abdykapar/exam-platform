"use client";
import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import { MiniFooter, PageHead } from "@/components/site/Brand";
import { ExamCard, ExamCardSkeleton } from "@/components/site/ExamCard";
import ExamCodeForm from "@/components/site/ExamCodeForm";
import { EmptyState, ErrorState, useFriendlyError } from "@/components/site/States";
import { api, type Category, type Exam } from "@/lib/api";
import { DIFFICULTIES } from "@/lib/format";

/*
 * Filters the exams API supports: category (one slug), difficulty, search, page.
 * TODO(backend): the design also has these; add them here once GET /api/exams accepts:
 *  - several categories at once (e.g. category=math,physics) → turn the category radios into checkboxes
 *  - language=ky|ru|en (needs a language field on exams)
 *  - minDuration / maxDuration (minutes) for the "Under 30 / 30–90 / Over 90 min" filter
 *  - price=free|paid (needs a price field on exams)
 *  - sort=popular|newest|shortest for the "Sort by" select (results are always newest first today)
 */
type Filters = { category: string; difficulty: string; search: string; page: number };
type Params = { search?: string; category?: string; difficulty?: string; page?: string };
type Result = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; exams: Exam[]; total: number; pages: number };

const fromParams = (p: Params): Filters => ({
  category: p.category ?? "",
  difficulty: (DIFFICULTIES as readonly string[]).includes(p.difficulty ?? "") ? p.difficulty! : "",
  search: p.search ?? "",
  page: Math.max(1, Number(p.page) || 1),
});

export default function ExamsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const t = useTranslations("catalogue");
  const tl = useTranslations("levels");
  const friendly = useFriendlyError();
  const initial = use(searchParams);
  const [filters, setFilters] = useState<Filters>(() => fromParams(initial));
  const [searchInput, setSearchInput] = useState(filters.search);
  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<Result>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);

  /** Changing any filter goes back to page 1 unless the page itself changes. */
  const update = useCallback((patch: Partial<Filters>) => {
    setResult({ status: "loading" });
    setFilters(f => ({ ...f, page: 1, ...patch }));
  }, []);

  // Search: wait for typing to pause
  useEffect(() => {
    if (searchInput.trim() === filters.search) return;
    const id = setTimeout(() => update({ search: searchInput.trim() }), 300);
    return () => clearTimeout(id);
  }, [searchInput, filters.search, update]);

  // Keep the URL in sync so filtered views can be shared and survive reloads
  useEffect(() => {
    const q = new URLSearchParams();
    if (filters.search) q.set("search", filters.search);
    if (filters.category) q.set("category", filters.category);
    if (filters.difficulty) q.set("difficulty", filters.difficulty);
    if (filters.page > 1) q.set("page", String(filters.page));
    window.history.replaceState(null, "", `/exams${q.size ? `?${q}` : ""}`);
  }, [filters]);

  useEffect(() => {
    let stale = false; // a newer request replaced this one
    api.exams.list({
      page: filters.page,
      ...(filters.search && { search: filters.search }),
      ...(filters.category && { category: filters.category }),
      ...(filters.difficulty && { difficulty: filters.difficulty }),
    })
      .then(res => { if (!stale) setResult({ status: "ok", ...res.data }); })
      .catch(err => { if (!stale) setResult({ status: "error", message: friendly(err, "errorExams") }); });
    return () => { stale = true; };
  }, [filters, reload, friendly]);

  useEffect(() => {
    // On failure the filter keeps only "All categories"; the details are in the console
    api.categories.list().then(res => setCategories(res.data.categories)).catch(() => {});
  }, []);

  const catName = categories.find(c => c.slug === filters.category)?.name ?? filters.category;
  const active = [
    filters.category && { label: catName, clear: () => update({ category: "" }) },
    filters.difficulty && { label: tl(filters.difficulty), clear: () => update({ difficulty: "" }) },
    filters.search && { label: `“${filters.search}”`, clear: () => { setSearchInput(""); update({ search: "" }); } },
  ].filter(Boolean) as { label: string; clear: () => void }[];
  const clearAll = () => { setSearchInput(""); update({ category: "", difficulty: "", search: "" }); };
  const panelFilters = (filters.category ? 1 : 0) + (filters.difficulty ? 1 : 0);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <PageHead crumbs={[{ label: t("home"), href: "/" }, { label: t("title") }]}>
        <div className="flex flex-wrap gap-4 sm:gap-5 justify-between items-center">
          <h1 className="text-[30px] sm:text-[40px] font-extrabold tracking-tight">{t("title")}</h1>
          <form role="search" onSubmit={e => { e.preventDefault(); update({ search: searchInput.trim() }); }}
            className="flex-[1_1_300px] max-w-[520px] flex items-center gap-2.5 bg-white border border-ink-300 rounded-[14px] px-3.5 min-h-[52px] focus-within:border-brand-600">
            <Search size={18} className="text-ink-600 shrink-0" aria-hidden="true" />
            <label className="flex-1 flex"><span className="sr-only-b">{t("searchLabel")}</span>
              <input type="search" value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder={t("searchPlaceholder")}
                className="flex-1 min-w-0 border-0 outline-none font-medium text-base bg-transparent placeholder:text-ink-400" />
            </label>
          </form>
        </div>
        <ExamCodeForm className="mt-5" />
      </PageHead>

      <section className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-[72px] flex flex-col min-[860px]:flex-row gap-6 min-[860px]:gap-8 items-stretch min-[860px]:items-start">
          {/* Mobile: filters live in a bottom sheet so the cards start on the first screen */}
          <button type="button" onClick={() => setSheetOpen(true)}
            className="min-[860px]:hidden btn-secondary w-full">
            <SlidersHorizontal size={16} /> {panelFilters ? t("filtersCount", { count: panelFilters }) : t("filters")}
          </button>

          <aside aria-label={t("filters")} className="hidden min-[860px]:flex w-[260px] shrink-0 card p-5 flex-col gap-5 sticky top-24">
            <div className="flex justify-between items-center">
              <span className="font-extrabold text-base">{t("filters")}</span>
              {active.length > 0 && (
                <button type="button" onClick={clearAll} className="text-[13px] font-bold text-brand-600 hover:text-brand-700 cursor-pointer">{t("clearAll")}</button>
              )}
            </div>
            <FilterFields name="d" categories={categories} value={filters} onChange={update} />
          </aside>

          <div className="flex-1 min-w-0">
            {result.status === "ok" && (
              <div className="text-[15px] font-semibold text-ink-600 mb-4">
                {t.rich(active.length ? "match" : "available", { count: result.total, b: c => <strong className="text-ink-900">{c}</strong> })}
              </div>
            )}
            {active.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {active.map(a => (
                  <button key={a.label} type="button" onClick={a.clear} aria-label={t("removeFilter", { label: a.label })}
                    className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full bg-brand-100 text-brand-700 text-[13px] font-bold hover:bg-brand-200 cursor-pointer">
                    {a.label} <span aria-hidden="true">✕</span>
                  </button>
                ))}
              </div>
            )}

            {result.status === "loading" ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
                {Array.from({ length: 6 }).map((_, i) => <ExamCardSkeleton key={i} />)}
              </div>
            ) : result.status === "error" ? (
              <ErrorState message={result.message} onRetry={() => { setResult({ status: "loading" }); setReload(n => n + 1); }} />
            ) : result.exams.length === 0 ? (
              <EmptyState title={t("emptyTitle")}>{active.length ? t("emptyFiltered") : t("emptyAll")}</EmptyState>
            ) : (
              <>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
                  {result.exams.map(exam => <ExamCard key={exam._id} exam={exam} />)}
                </div>
                {result.pages > 1 && (
                  <nav aria-label={t("pagination")} className="flex flex-wrap justify-center gap-2 mt-8">
                    <PageBtn disabled={filters.page === 1} onClick={() => update({ page: filters.page - 1 })} label={t("prev")}>←</PageBtn>
                    {Array.from({ length: result.pages }).map((_, i) => (
                      <PageBtn key={i} current={filters.page === i + 1} onClick={() => update({ page: i + 1 })}>{i + 1}</PageBtn>
                    ))}
                    <PageBtn disabled={filters.page === result.pages} onClick={() => update({ page: filters.page + 1 })} label={t("next")}>→</PageBtn>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {sheetOpen && (
        <FilterSheet categories={categories} value={filters} onClose={() => setSheetOpen(false)}
          onApply={v => { update(v); setSheetOpen(false); }} />
      )}

      <MiniFooter />
    </div>
  );
}

type FieldValue = Pick<Filters, "category" | "difficulty">;

function FilterFields({ name, categories, value, onChange }: {
  name: string; categories: Category[]; value: FieldValue; onChange: (v: Partial<FieldValue>) => void;
}) {
  const t = useTranslations("catalogue");
  const tl = useTranslations("levels");
  return (
    <>
      <fieldset>
        <legend className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-ink-600 mb-2">{t("category")}</legend>
        <Radio name={`${name}-cat`} checked={!value.category} onChange={() => onChange({ category: "" })}>{t("allCategories")}</Radio>
        {categories.map(c => (
          <Radio key={c._id} name={`${name}-cat`} checked={value.category === c.slug} onChange={() => onChange({ category: c.slug })} count={c.examCount}>
            {c.name}
          </Radio>
        ))}
      </fieldset>
      <fieldset>
        <legend className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-ink-600 mb-2">{t("level")}</legend>
        <Radio name={`${name}-diff`} checked={!value.difficulty} onChange={() => onChange({ difficulty: "" })}>{tl("any")}</Radio>
        {DIFFICULTIES.map(d => (
          <Radio key={d} name={`${name}-diff`} checked={value.difficulty === d} onChange={() => onChange({ difficulty: d })}>{tl(d)}</Radio>
        ))}
      </fieldset>
    </>
  );
}

/** Mobile bottom sheet: edits a draft and applies it in one go. */
function FilterSheet({ categories, value, onClose, onApply }: {
  categories: Category[]; value: FieldValue; onClose: () => void; onApply: (v: FieldValue) => void;
}) {
  const t = useTranslations("catalogue");
  const [draft, setDraft] = useState<FieldValue>({ category: value.category, difficulty: value.difficulty });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] bg-ink-900/50 flex items-end" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={e => e.stopPropagation()}
        className="w-full max-h-[85vh] bg-white rounded-t-3xl flex flex-col">
        <div className="flex justify-between items-center px-5 pt-5 pb-3">
          <h2 id="sheet-title" className="text-lg font-extrabold">{t("filters")}</h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="min-h-11 min-w-11 inline-flex items-center justify-center -mr-2 cursor-pointer"><X size={22} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4 flex flex-col gap-5">
          <FilterFields name="m" categories={categories} value={draft} onChange={v => setDraft(d => ({ ...d, ...v }))} />
        </div>
        <div className="flex gap-3 p-5 border-t border-ink-200">
          <button type="button" className="btn-secondary flex-1" onClick={() => setDraft({ category: "", difficulty: "" })}>{t("clearAll")}</button>
          <button type="button" className="btn-primary flex-1" onClick={() => onApply(draft)}>{t("apply")}</button>
        </div>
      </div>
    </div>
  );
}

function Radio({ name, checked, onChange, count, children }: {
  name: string; checked: boolean; onChange: () => void; count?: number; children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2.5 min-h-11 text-[15px] font-semibold cursor-pointer hover:text-brand-600">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="w-[18px] h-[18px] accent-brand-600" />
      <span className="flex-1">{children}</span>
      {count !== undefined && <span className="text-xs font-bold text-ink-600">{count}</span>}
    </label>
  );
}

function PageBtn({ current, disabled, onClick, label, children }: {
  current?: boolean; disabled?: boolean; onClick: () => void; label?: string; children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} aria-current={current ? "page" : undefined}
      className={`w-11 h-11 rounded-xl border text-sm font-bold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-default ${current ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-ink-300 text-ink-900 hover:border-brand-600"}`}>
      {children}
    </button>
  );
}
