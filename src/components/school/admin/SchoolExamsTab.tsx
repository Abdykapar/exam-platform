"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Copy, Eye, Pencil, Search } from "lucide-react";
import { api, type SchoolExam } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { ErrorBanner, errMsg, inputCls, StatusBadge } from "@/components/admin/ui";

/**
 * Every exam of the school. Authors (and the owner) edit theirs; colleagues can open
 * the others read-only or copy them. The owner chooses what the public page lists.
 */
export default function SchoolExamsTab({ isOwner }: { isOwner: boolean }) {
  const router = useRouter();
  const [exams, setExams] = useState<SchoolExam[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [mineOnly, setMineOnly] = useState(false);

  const load = useCallback(
    () => api.instructor.exams.school()
      .then(res => setExams(res.data.exams))
      .catch(err => setError(errMsg(err, "Failed to load school exams"))),
    [],
  );
  useEffect(() => { load(); }, [load]);

  const act = async (id: string, action: () => Promise<unknown>) => {
    setBusy(id);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(errMsg(err, "Action failed"));
    } finally {
      setBusy(null);
    }
  };

  const duplicate = (exam: SchoolExam) => act(exam._id, async () => {
    const res = await api.exams.duplicate(exam._id);
    router.push(`/admin/exams/${res.data.exam._id}`);
  });

  const toggleProfile = (exam: SchoolExam) => act(exam._id, async () => {
    await api.exams.update(exam._id, { showOnProfile: !exam.showOnProfile });
    await load();
  });

  const q = search.trim().toLowerCase();
  const visible = (exams ?? []).filter(e => (!mineOnly || e.canEdit) && e.title.toLowerCase().includes(q));

  return (
    <div className="space-y-4">
      <ErrorBanner message={error} />
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className={`${inputCls} pl-10`} placeholder="Search school exams…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-900 cursor-pointer">
          <input type="checkbox" checked={mineOnly} onChange={e => setMineOnly(e.target.checked)} className="w-4 h-4 rounded accent-brand-600" />
          Only ones I can edit
        </label>
      </div>
      <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
        {exams === null ? (
          <div className="h-48 animate-pulse bg-ink-50" />
        ) : visible.length === 0 ? (
          <div className="text-center py-16 text-ink-600">
            <p className="font-semibold text-ink-900">{exams.length ? "No exams match your filters" : "No school exams yet"}</p>
            {!exams.length && <Link href="/admin/exams/new" className="inline-block mt-3 text-brand-600 font-semibold hover:underline">Create one</Link>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">Exam</th>
                  <th className="text-left font-semibold px-3 py-3">Author</th>
                  <th className="text-left font-semibold px-3 py-3">Status</th>
                  <th className="text-left font-semibold px-3 py-3" title="Listed on the school's public page">On school page</th>
                  <th className="text-left font-semibold px-3 py-3">Updated</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {visible.map(exam => (
                  <tr key={exam._id} className={busy === exam._id ? "opacity-50" : ""}>
                    <td className="px-5 py-3.5 font-semibold text-ink-900">
                      <span className="text-xl mr-2">{exam.emoji}</span>{exam.title}
                    </td>
                    <td className="px-3 py-3.5 text-ink-600">{exam.instructor ? `${exam.instructor.firstName} ${exam.instructor.lastName}` : "—"}</td>
                    <td className="px-3 py-3.5"><StatusBadge published={exam.isPublished} /></td>
                    <td className="px-3 py-3.5">
                      {exam.canEdit ? (
                        <input type="checkbox" checked={!!exam.showOnProfile} disabled={busy !== null} onChange={() => toggleProfile(exam)}
                          aria-label={`Show ${exam.title} on the school page`} className="w-4 h-4 rounded accent-brand-600 cursor-pointer" />
                      ) : (
                        <span className="text-ink-600">{exam.showOnProfile ? "Yes" : "No"}</span>
                      )}
                      {exam.showOnProfile && !exam.isPublished && <span className="block text-xs text-amber-600">Shown once published</span>}
                    </td>
                    <td className="px-3 py-3.5 text-ink-600 whitespace-nowrap">{formatDate(exam.updatedAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        {exam.canEdit ? (
                          <Link href={`/admin/exams/${exam._id}`} title="Edit" className="p-2 rounded-lg text-ink-600 hover:bg-ink-100 hover:text-brand-600"><Pencil size={15} /></Link>
                        ) : (
                          <Link href={`/admin/school/exams/${exam._id}`} title="View" className="p-2 rounded-lg text-ink-600 hover:bg-ink-100 hover:text-brand-600"><Eye size={15} /></Link>
                        )}
                        <button type="button" onClick={() => duplicate(exam)} disabled={busy !== null} title="Make a copy to edit"
                          className="p-2 rounded-lg text-ink-600 hover:bg-ink-100 hover:text-brand-600"><Copy size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {!isOwner && (
        <p className="text-xs text-ink-600">You can edit the exams you made. To change a colleague&apos;s exam, make a copy.</p>
      )}
    </div>
  );
}
