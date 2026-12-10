"use client";
import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { ReactNode } from "react";

type ErrorKind = "errorExams" | "errorExam" | "errorGeneric";

/**
 * A user-facing message for a failed request. Network failures and server errors get friendly
 * wording (details are already in the console); 4xx messages from the API are meant for users.
 */
export function useFriendlyError() {
  const t = useTranslations("states");
  return useCallback((err: unknown, kind: ErrorKind = "errorGeneric") => {
    if (err instanceof ApiError && err.status >= 400 && err.status < 500) return err.message;
    if (err instanceof ApiError && err.status === 0 && kind === "errorGeneric") return t("errorNetwork");
    return t(kind);
  }, [t]);
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTranslations("states");
  return (
    <div role="alert" className="card text-center py-14 px-6 flex flex-col items-center gap-2">
      <p className="text-lg font-extrabold">{t("errorTitle")}</p>
      <p className="text-sm text-ink-600 max-w-md">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary mt-3"><RotateCcw size={16} /> {t("tryAgain")}</button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card text-center py-14 px-6">
      <p className="text-lg font-extrabold mb-1">{title}</p>
      {children && <div className="text-sm text-ink-600">{children}</div>}
    </div>
  );
}
