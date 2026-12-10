"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
  BookOpen, Briefcase, Calculator, Check, Code, FlaskConical, Landmark, Languages, Palette, Scale, Search, Stethoscope,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { SiteFooter } from "@/components/site/Brand";
import { ExamCard, ExamCardSkeleton } from "@/components/site/ExamCard";
import { EmptyState, ErrorState, useFriendlyError } from "@/components/site/States";
import { api, type Category, type Exam } from "@/lib/api";
import { DIFFICULTIES } from "@/lib/format";

/** Icon for a category tile, picked from its slug/name. */
const ICONS: [RegExp, LucideIcon][] = [
  [/math|algebra|geometr/i, Calculator],
  [/lang|english|kyrgyz|russian|til/i, Languages],
  [/scien|physic|chem|biolog/i, FlaskConical],
  [/hist|soci/i, Landmark],
  [/\bit\b|program|comput|code|tech/i, Code],
  [/busin|financ|econ/i, Briefcase],
  [/law|legal/i, Scale],
  [/medic|health/i, Stethoscope],
  [/art|music|design/i, Palette],
];
const iconFor = (c: Category) => ICONS.find(([re]) => re.test(`${c.slug} ${c.name}`))?.[1] ?? BookOpen;

const CHIPS = ["math", "kyrgyz", "english", "biology", "history", "programming"] as const;

type Load<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: T };

export default function HomePage() {
  const t = useTranslations("home");
  const tl = useTranslations("levels");
  const friendly = useFriendlyError();
  const router = useRouter();
  const [cats, setCats] = useState<Load<Category[]>>({ status: "loading" });
  const [exams, setExams] = useState<Load<Exam[]>>({ status: "loading" });
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [certId, setCertId] = useState("");

  const loadCats = useCallback(() => {
    api.categories.list()
      .then(r => setCats({ status: "ok", data: r.data.categories }))
      .catch(err => setCats({ status: "error", message: friendly(err) }));
  }, [friendly]);
  const loadExams = useCallback(() => {
    api.exams.list({ page: 1 })
      .then(r => setExams({ status: "ok", data: r.data.exams.slice(0, 3) }))
      .catch(err => setExams({ status: "error", message: friendly(err, "errorExams") }));
  }, [friendly]);

  useEffect(() => { loadCats(); loadExams(); }, [loadCats, loadExams]);

  const retry = (which: "cats" | "exams") => {
    if (which === "cats") { setCats({ status: "loading" }); loadCats(); } else { setExams({ status: "loading" }); loadExams(); }
  };

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (search.trim()) q.set("search", search.trim());
    if (difficulty) q.set("difficulty", difficulty);
    router.push(`/exams${q.size ? `?${q}` : ""}`);
  };

  const onVerify = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/verify${certId.trim() ? `?id=${encodeURIComponent(certId.trim().toUpperCase())}` : ""}`);
  };

  // Popular chips link to a matching category when one exists, otherwise to a title search
  const chipHref = (label: string) => {
    const c = cats.status === "ok" ? cats.data.find(x => x.name.toLowerCase() === label.toLowerCase()) : undefined;
    return c ? `/exams?category=${encodeURIComponent(c.slug)}` : `/exams?search=${encodeURIComponent(label)}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink-900">
      <Navbar />

      {/* Hero */}
      <section className="bg-ink-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-14 sm:pt-20 pb-14 sm:pb-[72px]">
          <div className="max-w-[840px]">
            <div className="inline-flex items-center gap-2 text-[13px] font-bold text-brand-600 bg-brand-100 px-3 py-1.5 rounded-full mb-6">
              {t("badge")}
            </div>
            <h1 className="mb-4 text-[38px] sm:text-[60px] leading-[1.08] font-extrabold tracking-[-0.03em]">
              {t("title1")}<br />{t("title2")}
            </h1>
            <p className="mb-9 text-[17px] sm:text-[19px] leading-relaxed text-ink-600">{t("lead")}</p>
          </div>
          <form role="search" onSubmit={onSearch}
            className="flex flex-wrap gap-2 bg-white border border-ink-300 rounded-[18px] p-2 shadow-[0_16px_40px_-20px_rgba(11,31,26,.25)] max-w-[980px]">
            <label className="flex-[999_1_260px] flex items-center gap-3 px-3.5 min-h-14">
              <Search size={20} className="text-ink-600 shrink-0" aria-hidden="true" />
              <span className="sr-only-b">{t("searchLabel")}</span>
              <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t("searchPlaceholder")}
                className="flex-1 min-w-0 border-0 outline-none font-medium text-[17px] bg-transparent placeholder:text-ink-400" />
            </label>
            <label className="flex-[1_1_180px] flex items-center sm:border-l border-ink-200 px-3.5 min-h-14">
              <span className="sr-only-b">{t("levelLabel")}</span>
              <select value={difficulty} onChange={e => setDifficulty(e.target.value)}
                className="w-full border-0 bg-transparent font-semibold text-[15px] outline-none cursor-pointer">
                <option value="">{tl("any")}</option>
                {DIFFICULTIES.map(d => <option key={d} value={d}>{tl(d)}</option>)}
              </select>
            </label>
            <button type="submit" className="btn-primary flex-[1_0_auto] sm:flex-none min-h-14 px-7 text-base">{t("search")}</button>
          </form>
          <div className="flex flex-wrap gap-2.5 mt-5 items-center">
            <span className="text-sm font-semibold text-ink-600 mr-1">{t("popular")}</span>
            {CHIPS.map(k => <Link key={k} className="chip" href={chipHref(t(`chips.${k}`))}>{t(`chips.${k}`)}</Link>)}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-16 sm:pt-[72px] pb-6">
          <div className="flex flex-wrap justify-between items-end gap-3 mb-7">
            <h2 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight">{t("categoriesTitle")}</h2>
            <Link href="/exams" className="text-[15px] font-bold text-brand-600 hover:text-brand-700">{t("allExams")}</Link>
          </div>
          {cats.status === "error" ? (
            <ErrorState message={cats.message} onRetry={() => retry("cats")} />
          ) : cats.status === "ok" && cats.data.length === 0 ? (
            <EmptyState title={t("categoriesEmpty")} />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
              {cats.status === "loading"
                ? Array.from({ length: 8 }).map((_, i) => <div key={i} aria-hidden="true" className="card h-[90px] animate-pulse bg-ink-50" />)
                : cats.data.map(c => {
                  const Icon = iconFor(c);
                  return (
                    <Link key={c._id} href={`/exams?category=${encodeURIComponent(c.slug)}`} className="card card-hover flex items-center gap-4 p-5">
                      <span aria-hidden="true" className="w-12 h-12 rounded-xl bg-ink-50 text-brand-600 inline-flex items-center justify-center shrink-0">
                        <Icon size={22} />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-base font-extrabold">{c.name}</span>
                        {c.examCount !== undefined && (
                          <span className="text-[13px] font-semibold text-ink-600">{t("examCount", { count: c.examCount })}</span>
                        )}
                      </span>
                    </Link>
                  );
                })}
            </div>
          )}
        </div>
      </section>

      {/* Latest exams */}
      <section>
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 pb-20">
          <h2 className="mb-7 text-[28px] sm:text-[32px] font-extrabold tracking-tight">{t("latestTitle")}</h2>
          {exams.status === "error" ? (
            <ErrorState message={exams.message} onRetry={() => retry("exams")} />
          ) : exams.status === "ok" && exams.data.length === 0 ? (
            <EmptyState title={t("latestEmpty")}>
              <Link href="/register" className="font-bold text-brand-600 hover:text-brand-700">{t("latestEmptyCta")}</Link>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
              {exams.status === "loading"
                ? Array.from({ length: 3 }).map((_, i) => <ExamCardSkeleton key={i} />)
                : exams.data.map(e => <ExamCard key={e._id} exam={e} />)}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-ink-50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20">
          <h2 className="mb-3 text-[32px] sm:text-[40px] font-extrabold tracking-tight">{t("howTitle")}</h2>
          <p className="mb-11 text-[17px] text-ink-600 max-w-[560px]">{t("howLead")}</p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
            {([1, 2, 3, 4] as const).map(i => (
              <div key={i} className="card p-6">
                <div className="w-9 h-9 rounded-[10px] bg-brand-600 text-white font-extrabold flex items-center justify-center mb-[18px]">{i}</div>
                <div className="text-lg font-extrabold mb-2">{t(`steps.s${i}t`)}</div>
                <div className="text-[15px] leading-relaxed text-ink-600">{t(`steps.s${i}`)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For teachers */}
      <section id="teachers" className="scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 flex flex-wrap gap-14 items-center">
          <div className="flex-[1_1_340px] min-w-0">
            <div className="text-[13px] font-extrabold text-brand-600 uppercase tracking-[0.08em] mb-3">{t("teachersKicker")}</div>
            <h2 className="mb-4 text-[32px] sm:text-[40px] leading-[1.12] font-extrabold tracking-tight">{t("teachersTitle")}</h2>
            <p className="mb-7 text-[17px] leading-relaxed text-ink-600">{t("teachersLead")}</p>
            <ul className="mb-8 flex flex-col gap-3 text-base font-semibold">
              {([1, 2, 3, 4] as const).map(i => (
                <li key={i} className="flex gap-2.5 items-center"><Check size={20} strokeWidth={2.5} className="text-brand-600 shrink-0" />{t(`teacherFeatures.f${i}`)}</li>
              ))}
            </ul>
            <Link href="/register" className="btn-primary min-h-[52px] px-6 text-[15px]">{t("teachersCta")}</Link>
          </div>
          {/* Illustration only: shows what a teacher sees after a sitting */}
          <div className="flex-[1_1_340px] min-w-0 bg-ink-50 rounded-3xl p-4 sm:p-7" aria-label={t("sampleLabel")} role="img">
            <div className="card p-5 mb-3">
              <div className="flex justify-between gap-3 text-[13px] font-bold text-ink-600 mb-3.5"><span>{t("sampleHead")}</span><span>{t("sampleWhen")}</span></div>
              {[
                ["Aibek T.", "90%", t("samplePassed"), "bg-brand-100 text-brand-700"],
                ["Nuriza K.", "80%", t("samplePassed"), "bg-brand-100 text-brand-700"],
                ["Aigerim M.", "47%", t("sampleRetake"), "bg-[#FDECE4] text-[#9A3412]"],
                ["Timur B.", "—", t("sampleSitting"), "bg-ink-100 text-ink-600"],
              ].map(([name, score, status, cls]) => (
                <div key={name} className="flex justify-between items-center py-2.5 border-t border-ink-100 text-[15px]">
                  <span className="font-semibold">{name}</span>
                  <span className="flex gap-4 items-center">
                    <span className="font-bold">{score}</span>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cls}`}>{status}</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[[t("sampleSubmitted"), "24 / 26"], [t("sampleAverage"), "71%"], [t("samplePassed"), "19"]].map(([k, v]) => (
                <div key={k} className="card rounded-[14px] p-3.5"><div className="text-xs font-bold text-ink-600">{k}</div><div className="text-xl sm:text-2xl font-extrabold">{v}</div></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Verify strip */}
      <section className="px-4 sm:px-8 pb-20">
        <div className="max-w-[1216px] mx-auto bg-brand-600 text-white rounded-3xl p-6 sm:p-10 flex flex-wrap gap-6 items-center justify-between">
          <div className="flex-[1_1_300px]">
            <h2 className="mb-1.5 text-[26px] sm:text-[28px] font-extrabold tracking-tight">{t("verifyTitle")}</h2>
            <p className="text-base text-[#D4EFE7]">{t("verifyLead")}</p>
          </div>
          <form onSubmit={onVerify} className="flex-[1_1_300px] flex flex-wrap gap-2.5">
            <label className="flex-[1_1_220px]"><span className="sr-only-b">{t("verifyLabel")}</span>
              <input type="text" value={certId} onChange={e => setCertId(e.target.value)} placeholder={t("verifyPlaceholder")}
                className="w-full min-h-[52px] px-4 rounded-xl border-0 bg-white font-semibold text-[15px] text-ink-900 placeholder:text-ink-400 outline-none focus:ring-2 focus:ring-white/60" />
            </label>
            <button type="submit" className="flex-[1_0_auto] sm:flex-none inline-flex items-center justify-center min-h-[52px] px-6 rounded-xl bg-ink-900 text-white font-bold text-[15px] hover:bg-ink-800 cursor-pointer">
              {t("verifyButton")}
            </button>
          </form>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
