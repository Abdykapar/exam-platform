"use client";
import { use, useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type MySchool, type School } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { schoolUrl } from "@/lib/site";
import { btnSecondary, ErrorBanner, errMsg } from "@/components/admin/ui";
import SchoolCard from "@/components/school/SchoolCard";
import SchoolLogo from "@/components/school/SchoolLogo";
import ProfileTab from "@/components/school/admin/ProfileTab";
import MembersTab from "@/components/school/admin/MembersTab";
import SchoolExamsTab from "@/components/school/admin/SchoolExamsTab";
import NewsTab from "@/components/school/admin/NewsTab";
import EventsTab from "@/components/school/admin/EventsTab";
import GalleryTab from "@/components/school/admin/GalleryTab";
import StaffTab from "@/components/school/admin/StaffTab";

type Tab = "exams" | "news" | "events" | "gallery" | "members" | "staff" | "profile";
/** label: key under schoolAdmin.page.tabs */
const OWNER_TABS: { id: Tab; label: string }[] = [
  { id: "exams", label: "exams" },
  { id: "news", label: "news" },
  { id: "events", label: "events" },
  { id: "gallery", label: "gallery" },
  { id: "members", label: "members" },
  { id: "staff", label: "staff" },
  { id: "profile", label: "profile" },
];
const TEACHER_TABS: { id: Tab; label: string }[] = [
  { id: "exams", label: "exams" },
  { id: "news", label: "news" },
  { id: "staff", label: "myProfile" },
];

/** text: key under schoolAdmin.page */
const STATUS_NOTE: Record<NonNullable<School["status"]>, { text: "" | "pending" | "suspended"; cls: string }> = {
  pending: { text: "pending", cls: "bg-amber-50 border-amber-200 text-amber-800" },
  active: { text: "", cls: "" },
  suspended: { text: "suspended", cls: "bg-red-50 border-red-200 text-red-700" },
};

export default function SchoolAdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: tabParam } = use(searchParams);
  const { user } = useAuth();
  const t = useTranslations("schoolAdmin.page");
  const [mine, setMine] = useState<MySchool | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>(OWNER_TABS.find(x => x.id === tabParam)?.id ?? "exams");

  const load = useCallback(() => {
    api.schools.mine().then(res => setMine(res.data)).catch(err => setError(errMsg(err, t("loadFailed"))));
  }, [t]);
  // Reload when membership changes (joined or created from the card below)
  useEffect(() => { load(); }, [load, user?.school]);

  if (!mine) return error ? <ErrorBanner message={error} /> : <div className="h-64 bg-white rounded-2xl border border-ink-200 animate-pulse" />;

  const { school, membership } = mine;
  if (!school || !membership) {
    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">{t("title")}</h1>
          <p className="text-sm text-ink-600 mt-1">{t("lead")}</p>
        </div>
        <SchoolCard />
      </div>
    );
  }

  const isOwner = membership.role === "owner";
  const tabs = isOwner ? OWNER_TABS : TEACHER_TABS;
  const current = tabs.some(x => x.id === tab) ? tab : "exams";
  const note = school.status ? STATUS_NOTE[school.status] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SchoolLogo school={school} className="w-12 h-12 rounded-xl border border-ink-200 text-2xl" />
          <div>
            <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900 leading-tight">{school.name}</h1>
            <p className="text-sm text-ink-600">{schoolUrl(school.subdomain).replace(/^https?:\/\//, "")} · {isOwner ? t("owner") : t("teacher")}</p>
          </div>
        </div>
        {school.status === "active" && (
          <a href={schoolUrl(school.subdomain)} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
            <ExternalLink size={15} /> {t("openSite")}
          </a>
        )}
      </div>

      {note?.text && <p className={`px-4 py-3 border rounded-xl text-sm font-medium ${note.cls}`}>{t(note.text)}</p>}

      <div role="tablist" className="flex gap-1 border-b border-ink-200 overflow-x-auto">
        {tabs.map(x => (
          <button key={x.id} role="tab" aria-selected={current === x.id} onClick={() => setTab(x.id)}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 -mb-px cursor-pointer whitespace-nowrap ${current === x.id ? "border-brand-600 text-brand-700" : "border-transparent text-ink-600 hover:text-ink-900"}`}>
            {t(`tabs.${x.label}`)}
          </button>
        ))}
      </div>

      {current === "exams" && <SchoolExamsTab isOwner={isOwner} />}
      {current === "news" && <NewsTab isOwner={isOwner} />}
      {current === "staff" && <StaffTab isOwner={isOwner} />}
      {isOwner && current === "events" && <EventsTab />}
      {isOwner && current === "gallery" && <GalleryTab />}
      {isOwner && current === "members" && <MembersTab />}
      {isOwner && current === "profile" && <ProfileTab school={school} onSaved={s => setMine(m => m && { ...m, school: { ...m.school!, ...s } })} />}
    </div>
  );
}
