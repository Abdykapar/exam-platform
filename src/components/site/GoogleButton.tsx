"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useFriendlyError } from "@/components/site/States";

/** The parts of Google Identity Services (accounts.google.com/gsi/client) we use. */
interface GoogleId {
  initialize(cfg: {
    client_id: string;
    callback: (res: { credential?: string }) => void;
    ux_mode?: "popup" | "redirect";
    context?: "signin" | "signup" | "use";
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(el: HTMLElement, opts: Record<string, string | number>): void;
}
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

// Shared across mounts: one config request and one script tag per page load
let configPromise: Promise<string | null> | null = null;
function loadClientId() {
  configPromise ??= api.auth.googleConfig()
    .then(r => r.data.clientId)
    .catch(() => { configPromise = null; return null; });
  return configPromise;
}

let scriptPromise: Promise<GoogleId> | null = null;
function loadGoogleScript() {
  scriptPromise ??= new Promise<GoogleId>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("GIS missing"));
    s.onerror = () => { scriptPromise = null; s.remove(); reject(new Error("GIS failed to load")); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * "Continue with Google" plus an "or" divider. Renders nothing when the server has no
 * Google client id, so the page looks as before until Google sign-in is configured.
 */
export default function GoogleButton({ mode, role, onSuccess, onError }: {
  mode: "signin" | "signup";
  /** For new accounts (register page). */
  role?: string;
  onSuccess: () => void;
  onError: (message: string) => void;
}) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const friendly = useFriendlyError();
  const { loginWithGoogle } = useAuth();
  const [clientId, setClientId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const holder = useRef<HTMLDivElement>(null);

  // Google keeps the first callback it was given; route it through a ref so it sees fresh props
  const handle = useRef<(credential: string) => void>(() => {});
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
    handle.current = async (credential: string) => {
      setBusy(true);
      try {
        await loginWithGoogle(credential, role);
        onSuccess();
      } catch (err) {
        onError(err instanceof ApiError ? friendly(err) : t("googleFailed"));
      } finally {
        setBusy(false);
      }
    };
  });

  useEffect(() => {
    let live = true;
    loadClientId().then(id => { if (live) setClientId(id); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let live = true;
    loadGoogleScript()
      .then(gis => {
        const el = holder.current;
        if (!live || !el) return;
        gis.initialize({
          client_id: clientId,
          ux_mode: "popup",
          context: mode,
          cancel_on_tap_outside: true,
          callback: res => { if (res.credential) handle.current(res.credential); else onErrorRef.current(t("googleFailed")); },
        });
        el.replaceChildren();
        gis.renderButton(el, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: mode === "signup" ? "signup_with" : "continue_with",
          logo_alignment: "center",
          locale,
          // Google allows 200–400px
          width: Math.max(200, Math.min(400, Math.floor(el.parentElement?.clientWidth ?? 400))),
        });
      })
      .catch(() => { if (live) onErrorRef.current(t("googleUnavailable")); });
    return () => { live = false; };
  }, [clientId, mode, locale, t]);

  if (!clientId) return null;
  return (
    <>
      <div className="flex justify-center min-h-[44px]" aria-busy={busy}>
        <div ref={holder} className={busy ? "opacity-50 pointer-events-none" : undefined} />
      </div>
      <div className="flex items-center gap-3 text-[13px] font-bold text-ink-600">
        <span className="flex-1 h-px bg-ink-200" />{t("orEmail")}<span className="flex-1 h-px bg-ink-200" />
      </div>
    </>
  );
}
