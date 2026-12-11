"use client";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Globe } from "lucide-react";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/locales";
import { sharedCookieDomain } from "@/lib/site";

/** Saves the language in a cookie; the server reads it and re-renders with <html lang> set. */
export default function LanguageSwitcher({ className = "", bordered = false }: { className?: string; bordered?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("lang");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = (next: Locale) => {
    const domain = sharedCookieDomain();
    // An older cookie set without a domain would be sent first and win: remove it
    if (domain) document.cookie = `${LOCALE_COOKIE}=; path=/; max-age=0`;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${domain}`;
    startTransition(() => router.refresh());
  };

  return (
    <label className={`flex items-center gap-1.5 text-sm font-bold text-ink-600 ${className}`}>
      <Globe size={16} aria-hidden="true" />
      <span className="sr-only-b">{t("label")}</span>
      <select value={locale} disabled={pending} onChange={e => change(e.target.value as Locale)}
        className={`min-h-10 bg-transparent font-bold text-ink-900 cursor-pointer outline-none ${bordered ? "border border-ink-300 rounded-[10px] px-2 bg-white" : "border-0"}`}>
        {LOCALES.map(l => <option key={l} value={l}>{LOCALE_NAMES[l]}</option>)}
      </select>
    </label>
  );
}
