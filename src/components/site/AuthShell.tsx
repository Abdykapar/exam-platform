"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Logo } from "@/components/site/Brand";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";

/** Split layout for log in / sign up: teal brand panel + form with tabs. mode "plain" hides the tabs. */
export default function AuthShell({ mode, next, children }: { mode: "login" | "register" | "plain"; next?: string; children: ReactNode }) {
  const t = useTranslations("auth");
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  const tab = (active: boolean) =>
    `flex-1 min-h-11 rounded-[10px] text-sm font-extrabold inline-flex items-center justify-center transition-colors ${
      active ? "bg-white text-ink-900 shadow-[0_1px_2px_rgba(11,31,26,.1)]" : "text-ink-600 hover:text-ink-900"
    }`;
  return (
    <div className="min-h-screen bg-white flex flex-wrap">
      <section className="flex-[1_1_420px] bg-brand-600 text-white p-6 sm:p-12 flex flex-col justify-between gap-8 sm:gap-10">
        <Logo inverse />
        <div className="hidden sm:block">
          <h1 className="mb-4 text-[34px] sm:text-[44px] leading-[1.1] font-extrabold tracking-[-0.03em] max-w-[460px]">{t("panelTitle")}</h1>
          <ul className="flex flex-col gap-3.5 text-base font-semibold text-[#E3F5EF]">
            {(["point1", "point2", "point3"] as const).map(p => (
              <li key={p} className="flex gap-2.5 items-center"><Check size={20} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />{t(p)}</li>
            ))}
          </ul>
        </div>
        <div className="hidden sm:block text-[13px] font-semibold text-[#BFE6DA]">bilim.biz</div>
      </section>

      <section className="flex-[1_1_420px] flex items-center justify-center px-4 sm:px-8 py-8 sm:py-12">
        <div className="w-full max-w-[440px] flex flex-col gap-5">
          <div className="flex justify-end"><LanguageSwitcher bordered /></div>
          {mode !== "plain" && (
            <div role="tablist" aria-label={t("tabs")} className="flex gap-1 bg-ink-50 rounded-[14px] p-1">
              <Link href={`/login${q}`} role="tab" aria-selected={mode === "login"} className={tab(mode === "login")}>{t("login")}</Link>
              <Link href={`/register${q}`} role="tab" aria-selected={mode === "register"} className={tab(mode === "register")}>{t("signup")}</Link>
            </div>
          )}
          {children}
        </div>
      </section>
    </div>
  );
}

export const authField = "flex flex-col gap-1.5 text-[13px] font-bold text-ink-600";
export const authInput = "input min-h-12 text-[15px] px-3.5 rounded-xl";
