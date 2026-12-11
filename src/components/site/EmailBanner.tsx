"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { MailWarning, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const DISMISS_KEY = "emailBannerDismissed";

/** Reminds signed-in users to confirm their email. Hidden for the rest of the session once closed. */
export default function EmailBanner({ inline = false }: { inline?: boolean }) {
  const t = useTranslations("confirm");
  const { user } = useAuth();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(() => typeof window !== "undefined" && sessionStorage.getItem(DISMISS_KEY) === "1");

  if (!user || user.isGuest || user.emailVerified !== false || dismissed || pathname.startsWith("/confirm-email")) return null;

  const close = () => { sessionStorage.setItem(DISMISS_KEY, "1"); setDismissed(true); };
  const body = (
    <div className="flex items-center gap-3 text-sm font-semibold">
      <MailWarning size={18} aria-hidden="true" className="shrink-0" />
      <p className="flex-1 min-w-0">
        {t.rich("banner", { email: user.email, b: c => <strong className="break-all">{c}</strong> })}{" "}
        <Link href={`/confirm-email?next=${encodeURIComponent(pathname)}`} className="font-extrabold underline underline-offset-2 whitespace-nowrap">{t("bannerCta")}</Link>
      </p>
      <button type="button" onClick={close} aria-label={t("dismiss")} className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
  return inline ? (
    <div role="status" className="rounded-xl border border-[#F3D9A4] bg-[#FFF6E5] text-[#7A4B00] px-4 py-2">{body}</div>
  ) : (
    <div role="status" className="print:hidden bg-[#FFF6E5] border-b border-[#F3D9A4] text-[#7A4B00]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2">{body}</div>
    </div>
  );
}
