"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Building2, DoorOpen, FileText, FolderOpen, Loader2, Printer, School, ShieldAlert } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";

const NAV = [
  { href: "/admin/exams", label: "Exams", icon: FileText },
  { href: "/admin/categories", label: "Categories", icon: FolderOpen },
  { href: "/admin/offline", label: "Paper exams", icon: Printer },
  { href: "/admin/seating", label: "Exam rooms", icon: DoorOpen },
  { href: "/admin/school", label: "My school", icon: School },
];

/** Platform admins only. */
const ADMIN_NAV = [{ href: "/admin/schools", label: "Schools", icon: Building2 }];

export default function AdminShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-ink-600 gap-2">
        <Loader2 size={18} className="animate-spin" /> Loading…
      </div>
    );
  }

  if (user.role === "student") {
    return (
      <div className="min-h-screen bg-ink-50">
        <Navbar />
        <div className="max-w-md mx-auto py-24 px-4 text-center">
          <ShieldAlert size={40} className="mx-auto text-amber-500 mb-4" />
          <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900 mb-2">Not authorized</h1>
          <p className="text-ink-600 text-sm mb-6">Only teachers and admins can create exams.</p>
          <Link href="/dashboard" className="btn-primary">Go to your dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink-50 print:bg-white">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-6 lg:gap-8 print:block print:p-0 print:max-w-none">
        <aside className="lg:w-56 shrink-0 print:hidden">
          <nav className="card rounded-[20px] p-3 flex lg:flex-col gap-1 lg:sticky lg:top-24 overflow-x-auto">
            <div className="hidden lg:block px-3 pt-2 pb-3 text-xs font-extrabold text-ink-600 uppercase tracking-[0.08em]">
              {user.role === "admin" ? "Admin" : "Teacher"}
            </div>
            {[...NAV, ...(user.role === "admin" ? ADMIN_NAV : [])].map(({ href, label, icon: Icon }) => {
              // "/admin/school" must not light up on "/admin/schools"
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link key={href} href={href}
                  className={`flex items-center gap-2.5 min-h-11 px-3 rounded-xl text-[15px] font-bold whitespace-nowrap transition-colors ${active ? "bg-brand-100 text-brand-700" : "text-ink-900 hover:bg-ink-50"}`}>
                  <Icon size={16} /> {label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
