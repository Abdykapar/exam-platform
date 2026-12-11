"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Menu, X, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Logo } from "@/components/site/Brand";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import EmailBanner from "@/components/site/EmailBanner";

export default function Navbar() {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const canManage = user && user.role !== "student";

  const links = [
    { href: "/exams", label: t("exams") },
    { href: "/#how", label: t("how") },
    { href: "/#teachers", label: t("teachers") },
    { href: "/verify", label: t("verify") },
  ];
  const isActive = (href: string) => !href.includes("#") && pathname.startsWith(href);

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.push("/");
  };

  return (
    <>
    <header className="print:hidden sticky top-0 z-50 bg-white border-b border-ink-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-[72px] flex items-center justify-between gap-6">
        <Logo />

        <nav aria-label={t("main")} className="hidden lg:flex gap-7 text-[15px] font-semibold">
          {links.map(l => (
            <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
              className={`transition-colors hover:text-brand-600 ${isActive(l.href) ? "text-brand-600" : "text-ink-900"}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <LanguageSwitcher />
          {/* Fixed minimum width so the header doesn't jump when the session finishes loading */}
          <div className="flex items-center justify-end gap-3 min-w-[230px]">
            {loading ? (
              <span aria-hidden="true" className="h-11 w-[200px] rounded-xl bg-ink-50 animate-pulse" />
            ) : user ? (
              <>
                {canManage && <Link href="/admin" className="text-sm font-bold text-ink-900 hover:text-brand-600 px-2">{t("teach")}</Link>}
                <Link href="/dashboard" className="flex items-center gap-2.5 text-sm font-bold text-ink-900 hover:text-brand-600">
                  <span aria-hidden="true"
                    className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 inline-flex items-center justify-center font-extrabold text-[13px]">
                    {user.firstName[0]}{user.lastName[0]}
                  </span>
                  {t("myExams")}
                </Link>
                <button onClick={handleLogout} title={t("logout")} aria-label={t("logout")}
                  className="p-2 text-ink-600 hover:text-ink-900 hover:bg-ink-50 rounded-lg transition-colors cursor-pointer">
                  <LogOut size={17} />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-bold text-ink-900 hover:text-brand-600 px-3">{t("login")}</Link>
                <Link href="/register" className="btn-primary">{t("signup")}</Link>
              </>
            )}
          </div>
        </div>

        <button className="lg:hidden p-2 -mr-2 text-ink-900 min-h-11 min-w-11 inline-flex items-center justify-center cursor-pointer"
          onClick={() => setOpen(!open)} aria-label={t("menu")} aria-expanded={open}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-ink-200 bg-white px-4 py-4 space-y-1">
          {links.map(l => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
              className="flex items-center min-h-11 px-3 text-[15px] font-semibold text-ink-900 rounded-xl hover:bg-ink-50">
              {l.label}
            </Link>
          ))}
          <div className="px-3 py-1"><LanguageSwitcher bordered /></div>
          <div className="pt-3 border-t border-ink-200 flex flex-col gap-2">
            {loading ? null : user ? (
              <>
                {canManage && <Link href="/admin" onClick={() => setOpen(false)} className="btn-secondary">{t("teach")}</Link>}
                <Link href="/dashboard" onClick={() => setOpen(false)} className="btn-primary">{t("myExams")}</Link>
                <button onClick={handleLogout} className="btn-secondary">{t("logout")}</button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="btn-secondary">{t("login")}</Link>
                <Link href="/register" onClick={() => setOpen(false)} className="btn-primary">{t("signup")}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
    <EmailBanner />
    </>
  );
}
