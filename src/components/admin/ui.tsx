import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api";

export const inputCls = "input";

export const btnPrimary = "btn-primary";

export const btnSecondary = "btn-secondary";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-bold text-ink-600 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-400 mt-1">{hint}</span>}
    </label>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium">
      <AlertCircle size={16} className="shrink-0 mt-0.5" /> {message}
    </div>
  );
}

export function StatusBadge({ published }: { published: boolean }) {
  const t = useTranslations("admin");
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${published ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-600"}`}>
      {published ? t("published") : t("draft")}
    </span>
  );
}

/** Generic failure lines in the page's language (<html lang>), since errMsg runs outside React. */
const GENERIC = {
  en: { network: "We couldn't reach Bilim right now. Please check your connection and try again.", retry: "Please try again." },
  ru: { network: "Сейчас не удаётся связаться с Bilim. Проверьте подключение и попробуйте ещё раз.", retry: "Попробуйте ещё раз." },
  ky: { network: "Азыр Bilim менен байланышуу мүмкүн эмес. Интернетти текшерип, кайра аракет кылыңыз.", retry: "Кайра аракет кылыңыз." },
};
const generic = () => {
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang;
  return GENERIC[lang as keyof typeof GENERIC] ?? GENERIC.en;
};

/** API 4xx messages are meant for users; network and server failures get a friendly line (details are in the console). */
export const errMsg = (err: unknown, fallback: string) => {
  if (err instanceof ApiError) {
    if (err.status === 0) return generic().network;
    if (err.status >= 500) return `${fallback}. ${generic().retry}`;
  }
  return err instanceof Error ? err.message : fallback;
};
