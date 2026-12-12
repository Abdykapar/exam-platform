"use client";
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { api, type AdminSchool, type SchoolStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDate } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, inputCls } from "@/components/admin/ui";
import SchoolLogo from "@/components/school/SchoolLogo";

const FILTERS: { id: SchoolStatus | ""; label: string }[] = [
  { id: "pending", label: "Waiting for review" },
  { id: "active", label: "Live" },
  { id: "suspended", label: "Suspended" },
  { id: "", label: "All" },
];

const BADGE: Record<SchoolStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  active: "bg-brand-100 text-brand-700",
  suspended: "bg-red-100 text-red-700",
};
const BADGE_LABEL: Record<SchoolStatus, string> = { pending: "Pending", active: "Live", suspended: "Suspended" };

/** Platform admins approve new schools before their public page goes online. */
export default function AdminSchoolsPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<SchoolStatus | "">("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ schools: AdminSchool[]; total: number; pages: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    api.admin.schools({ status: status || undefined, search: search.trim() || undefined, page })
      .then(res => setData(res.data))
      .catch(err => setError(errMsg(err, "Failed to load schools")));
  }, [status, search, page]);

  useEffect(() => {
    if (user?.role !== "admin") return;
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, user?.role]);

  if (user?.role !== "admin") return <ErrorBanner message="Only Bilim admins can review schools." />;

  const setStatusOf = async (s: AdminSchool, next: SchoolStatus) => {
    if (next === "suspended" && !confirm(`Suspend ${s.name}? Its public page goes offline and the owner gets an email.`)) return;
    setBusy(s._id);
    setError("");
    try {
      await api.admin.setSchoolStatus(s._id, next);
      load();
    } catch (err) {
      setError(errMsg(err, "Failed to update the school"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">Schools</h1>
        <p className="text-sm text-ink-600 mt-1">New schools appear here. Approving one puts its page online at its own address.</p>
      </div>
      <ErrorBanner message={error} />
      <div className="flex flex-wrap gap-3">
        <div className="flex gap-1 bg-white border border-ink-200 rounded-xl p-1">
          {FILTERS.map(f => (
            <button key={f.id || "all"} type="button" onClick={() => { setStatus(f.id); setPage(1); }}
              className={`px-3 min-h-9 rounded-lg text-sm font-bold cursor-pointer ${status === f.id ? "bg-brand-100 text-brand-700" : "text-ink-600 hover:text-ink-900"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className={`${inputCls} pl-10`} placeholder="Search by name or address…" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
        {!data ? (
          <div className="h-48 animate-pulse bg-ink-50" />
        ) : data.schools.length === 0 ? (
          <p className="text-center py-16 text-ink-600 font-semibold">No schools here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left font-semibold px-5 py-3">School</th>
                  <th className="text-left font-semibold px-3 py-3">Owner</th>
                  <th className="text-center font-semibold px-3 py-3">Teachers</th>
                  <th className="text-left font-semibold px-3 py-3">Registered</th>
                  <th className="text-left font-semibold px-3 py-3">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.schools.map(s => (
                  <tr key={s._id} className={busy === s._id ? "opacity-50" : ""}>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-ink-900 flex items-center gap-2">
                        <SchoolLogo school={s} className="w-6 h-6 rounded-md text-base" /> {s.name}
                      </div>
                      <div className="text-xs text-ink-600">
                        {s.status === "active"
                          ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-brand-600">{s.url.replace(/^https?:\/\//, "")} <ExternalLink size={11} /></a>
                          : s.url.replace(/^https?:\/\//, "")}
                        {s.city && ` · ${s.city}`}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      {s.owner ? <><div>{s.owner.firstName} {s.owner.lastName}</div><div className="text-xs text-ink-600">{s.owner.email}</div></> : "—"}
                    </td>
                    <td className="px-3 py-3.5 text-center">{s.memberCount}</td>
                    <td className="px-3 py-3.5 text-ink-600 whitespace-nowrap">{formatDate(s.createdAt)}</td>
                    <td className="px-3 py-3.5"><span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${BADGE[s.status]}`}>{BADGE_LABEL[s.status]}</span></td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        {s.status !== "active" && (
                          <button type="button" disabled={busy !== null} onClick={() => setStatusOf(s, "active")} className={btnPrimary}>
                            {s.status === "pending" ? "Approve" : "Reactivate"}
                          </button>
                        )}
                        {s.status !== "suspended" && (
                          <button type="button" disabled={busy !== null} onClick={() => setStatusOf(s, "suspended")} className={btnSecondary}>
                            {s.status === "pending" ? "Decline" : "Suspend"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" className={btnSecondary} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="text-ink-600">Page {page} of {data.pages}</span>
          <button type="button" className={btnSecondary} disabled={page >= data.pages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
