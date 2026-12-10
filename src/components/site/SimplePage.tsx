import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { MiniFooter } from "@/components/site/Brand";

/** A centred message page: 404, forgot password, info pages. */
export default function SimplePage({ title, children, actions }: { title: string; children: ReactNode; actions: { href: string; label: string; primary?: boolean }[] }) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-xl w-full text-center">
          <h1 className="text-[32px] sm:text-[40px] font-extrabold tracking-tight mb-3">{title}</h1>
          <div className="text-[17px] leading-relaxed text-ink-600 mb-8">{children}</div>
          <div className="flex flex-wrap gap-3 justify-center">
            {actions.map(a => (
              <Link key={a.href} href={a.href} className={a.primary ? "btn-primary min-h-12 px-6" : "btn-secondary min-h-12 px-6"}>{a.label}</Link>
            ))}
          </div>
        </div>
      </main>
      <MiniFooter />
    </div>
  );
}
