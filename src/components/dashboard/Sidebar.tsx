"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LayoutDashboard, ListChecks, LogOut, PenSquare, School, Search, Settings } from "lucide-react";
import type { User } from "@/lib/api";
import { Logo } from "@/components/site/Brand";

/** The dashboard's navigation, with the user and Log out at the bottom. */
export default function Sidebar({ user, onLogout }: { user: User; onLogout: () => void }) {
  const t = useTranslations("dashboard");
  const tn = useTranslations("nav");
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  // On phones the menu is a sideways-scrolling row: bring the current page's item into view
  useEffect(() => {
    nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);
  const items = [
    { icon: LayoutDashboard, label: t("dashboard"), href: "/dashboard" },
    { icon: Search, label: t("findExams"), href: "/exams" },
    { icon: ListChecks, label: t("results"), href: "/dashboard#results" },
    ...(user.role !== "student" ? [{ icon: PenSquare, label: t("teach"), href: "/admin" }] : []),
    ...(user.school ? [{ icon: School, label: t("mySchool"), href: "/admin/school" }] : []),
    { icon: Settings, label: t("settings"), href: "/dashboard/settings" },
  ];
  const roleLabel = user.isGuest ? t("guest") : user.role === "student" ? t("student") : user.role === "admin" ? t("admin") : t("teacher");
  return (
    <aside className="lg:w-[260px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-ink-200 px-4 py-3 lg:py-5 flex flex-col gap-3 lg:gap-1 lg:sticky lg:top-0 lg:h-screen">
      <div className="flex items-center justify-between lg:px-2.5 lg:pt-1.5 lg:pb-[22px]">
        <Logo />
        <button onClick={onLogout} aria-label={tn("logout")} className="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center text-ink-600 cursor-pointer"><LogOut size={18} /></button>
      </div>
      <nav ref={nav} aria-label={t("nav")} className="flex lg:flex-col gap-1 overflow-x-auto -mx-1 px-1">
        {items.map(({ icon: Icon, label, href }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 min-h-11 px-3 rounded-xl text-[15px] font-bold whitespace-nowrap transition-colors ${active ? "bg-brand-100 text-brand-700" : "text-ink-900 hover:bg-ink-50"}`}>
              <Icon size={18} aria-hidden="true" /> {label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden lg:flex mt-auto items-center gap-2.5 px-2.5 pt-3 border-t border-ink-200">
        <span aria-hidden="true" className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 inline-flex items-center justify-center font-extrabold text-[13px] shrink-0">
          {user.firstName[0]}{user.lastName[0]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-extrabold truncate">{user.firstName} {user.lastName}</div>
          <div className="text-xs font-semibold text-ink-600">{roleLabel}</div>
        </div>
        <button onClick={onLogout} title={tn("logout")} aria-label={tn("logout")}
          className="p-2 text-ink-600 hover:text-ink-900 hover:bg-ink-50 rounded-lg cursor-pointer"><LogOut size={17} /></button>
      </div>
    </aside>
  );
}
