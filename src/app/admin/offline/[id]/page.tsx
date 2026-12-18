"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { ChevronLeft, Download, FileKey, Loader2, Pencil, Search, Sheet, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, download, type OfflineSessionFull, type OfflineSheet, type PdfKind } from "@/lib/api";
import { fileSafe, formatDate } from "@/lib/format";
import SheetEntry from "@/components/admin/SheetEntry";
import { btnSecondary, ErrorBanner, errMsg, inputCls } from "@/components/admin/ui";

export default function OfflineSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [session, setSession] = useState<OfflineSessionFull | null>(null);
  const [sheets, setSheets] = useState<OfflineSheet[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null); // which download is running
  const [editing, setEditing] = useState<OfflineSheet | null>(null);
  const [search, setSearch] = useState("");
  const t = useTranslations("paper");

  useEffect(() => {
    Promise.all([api.offline.get(id), api.offline.sheets(id)])
      .then(([s, sh]) => {
        setSession(s.data.session);
        setSheets(sh.data.sheets);
      })
      .catch(err => setError(errMsg(err, t("sessionLoadFailed"))));
  }, [id, t]);

  if (!session) {
    return error ? (
      <div className="space-y-4">
        <ErrorBanner message={error} />
        <Link href="/admin/offline" className="text-brand-600 font-semibold hover:underline">{t("back")}</Link>
      </div>
    ) : (
      <div className="h-64 bg-white rounded-2xl border border-ink-200 animate-pulse" />
    );
  }

  const base = fileSafe(session.name) || "session";

  const fetchFile = async (key: string, path: string, filename: string) => {
    setBusy(key);
    setError("");
    try {
      await download(path, filename);
    } catch (err) {
      setError(errMsg(err, t("downloadFailed")));
    } finally {
      setBusy(null);
    }
  };

  const pdf = (kind: PdfKind, variant?: string) =>
    fetchFile(`${kind}${variant ?? ""}`, api.offline.pdfPath(session._id, kind, variant), `${base}-${kind}${variant ? `-${variant}` : ""}.pdf`);

  const saved = (sheet: OfflineSheet) => {
    setSheets(list => (list.some(s => s._id === sheet._id) ? list.map(s => (s._id === sheet._id ? sheet : s)) : [...list, sheet]));
    setEditing(null);
  };

  const removeSheet = async (sheet: OfflineSheet) => {
    if (!confirm(sheet.studentName ? t("confirmDeleteSheetNamed", { number: sheet.number, name: sheet.studentName }) : t("confirmDeleteSheet", { number: sheet.number }))) return;
    try {
      await api.offline.removeSheet(session._id, sheet._id);
      setSheets(list => list.filter(s => s._id !== sheet._id));
    } catch (err) {
      setError(errMsg(err, t("deleteSheetFailed")));
    }
  };

  const removeSession = async () => {
    if (!confirm(t("confirmDelete", { name: session.name, count: sheets.length }))) return;
    try {
      await api.offline.remove(session._id);
      router.push("/admin/offline");
    } catch (err) {
      setError(errMsg(err, t("deleteFailed")));
    }
  };

  const passed = sheets.filter(s => s.passed).length;
  const avg = sheets.length ? Math.round(sheets.reduce((sum, s) => sum + s.score, 0) / sheets.length) : 0;
  const query = search.trim().toLowerCase();
  const visible = [...sheets]
    .sort((a, b) => b.number - a.number)
    .filter(s => !query || s.studentName.toLowerCase().includes(query) || String(s.number) === query);

  const DownloadButton = ({ id: key, onClick, children }: { id: string; onClick: () => void; children: React.ReactNode }) => (
    <button onClick={onClick} disabled={busy !== null} className={`${btnSecondary} !py-2 !px-3`}>
      {busy === key ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {children}
    </button>
  );

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <Link href="/admin/offline" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-brand-600 mb-2">
          <ChevronLeft size={15} /> {t("title")}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-4xl">{session.examEmoji}</span>
            <div className="min-w-0">
              <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900 truncate">{session.name}</h1>
              <p className="text-sm text-ink-600">
                {[session.examTitle, formatDate(session.date), t("questions", { count: session.questionCount }), t("passMark", { pass: session.passingScore })].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <button onClick={removeSession} className="p-2 rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600" title={t("deleteSession")}>
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      {/* 1. Print */}
      <section className="bg-white rounded-2xl border border-ink-200 p-5">
        <h2 className="font-bold text-ink-900 mb-1">{t("print")}</h2>
        <p className="text-sm text-ink-600 mb-4">
          {t("printLead")}
        </p>
        <div className="space-y-2">
          {session.variants.map(v => (
            <div key={v.letter} className="flex flex-wrap items-center gap-2">
              <span className="w-24 text-sm font-semibold text-ink-900">{t("version", { letter: v.letter })}</span>
              <DownloadButton id={`booklet${v.letter}`} onClick={() => pdf("booklet", v.letter)}>{t("booklet")}</DownloadButton>
              <DownloadButton id={`answer-sheet${v.letter}`} onClick={() => pdf("answer-sheet", v.letter)}>{t("answerSheet")}</DownloadButton>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-ink-100">
            <span className="w-24 text-sm font-semibold text-ink-900">{t("teacher")}</span>
            <button onClick={() => pdf("answer-key")} disabled={busy !== null} className={`${btnSecondary} !py-2 !px-3`}>
              {busy === "answer-key" ? <Loader2 size={15} className="animate-spin" /> : <FileKey size={15} />} {t("answerKey")}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Enter answers */}
      <section className="space-y-2">
        <h2 className="font-bold text-ink-900">{t("grade")}</h2>
        {editing ? (
          <SheetEntry key={editing._id} session={session} editing={editing} onSaved={saved} onCancel={() => setEditing(null)} />
        ) : (
          <SheetEntry session={session} onSaved={saved} />
        )}
        <p className="text-xs text-ink-400">{t("scanSoon")}</p>
      </section>

      {/* 3. Results */}
      <section className="bg-white rounded-2xl border border-ink-200">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-4">
          <div>
            <h2 className="font-bold text-ink-900">{t("results")}</h2>
            <p className="text-sm text-ink-600">
              {t("sheets", { count: sheets.length })}
              {sheets.length > 0 && t("summary", { avg, passed, pct: Math.round((passed / sheets.length) * 100) })}
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input className={`${inputCls} !py-2 pl-8 w-44`} placeholder={t("search")} value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button onClick={() => fetchFile("csv", api.offline.csvPath(session._id), `${base}-${t("fileSuffix")}.csv`)} disabled={busy !== null || !sheets.length}
              className={`${btnSecondary} !py-2 !px-3`}>
              {busy === "csv" ? <Loader2 size={15} className="animate-spin" /> : <Sheet size={15} />} {t("exportCsv")}
            </button>
          </div>
        </div>
        {sheets.length === 0 ? (
          <p className="text-center text-sm text-ink-600 pb-10">{t("noSheets")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-semibold px-5 py-2.5">#</th>
                  <th className="text-left font-semibold px-3 py-2.5">{t("colName")}</th>
                  <th className="text-center font-semibold px-3 py-2.5">{t("colVersion")}</th>
                  <th className="text-right font-semibold px-3 py-2.5">{t("colScore")}</th>
                  <th className="text-right font-semibold px-3 py-2.5">{t("colCorrect")}</th>
                  <th className="text-left font-semibold px-3 py-2.5">{t("colResult")}</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {visible.map(s => (
                  <tr key={s._id} className={editing?._id === s._id ? "bg-brand-50/50" : ""}>
                    <td className="px-5 py-2.5 text-ink-400 font-mono">{s.number}</td>
                    <td className="px-3 py-2.5 font-medium text-ink-900">{s.studentName || <span className="text-ink-400 font-normal">{t("noName")}</span>}</td>
                    <td className="px-3 py-2.5 text-center font-semibold text-ink-600">{s.variant}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-ink-900">{s.score}%</td>
                    <td className="px-3 py-2.5 text-right text-ink-600">{s.correctCount}/{s.totalQuestions}</td>
                    <td className="px-3 py-2.5">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${s.passed ? "bg-brand-100 text-brand-700" : "bg-red-100 text-red-700"}`}>
                        {s.passed ? t("passed") : t("failed")}
                      </span>
                    </td>
                    <td className="px-5 py-2.5">
                      <div className="flex justify-end gap-0.5">
                        <button onClick={() => { setEditing(s); window.scrollTo({ top: 0, behavior: "smooth" }); }} title={t("edit")}
                          className="p-1.5 rounded-lg text-ink-400 hover:bg-ink-100 hover:text-brand-600"><Pencil size={14} /></button>
                        <button onClick={() => removeSheet(s)} title={t("delete")}
                          className="p-1.5 rounded-lg text-ink-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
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
