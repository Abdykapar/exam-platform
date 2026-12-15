"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU_ID = "t-menu";

type Menu = { open: boolean; toggle: () => void; close: (refocus?: boolean) => void; button: React.RefObject<HTMLButtonElement | null> };
const MenuContext = createContext<Menu | null>(null);

/**
 * The site's address bar shows /news while the app renders /s/<school>/news (src/proxy.ts),
 * and usePathname may return either: drop the prefix so server and browser agree.
 */
function useSitePath() {
  return (usePathname() ?? "/").replace(/^\/s\/[^/]+/, "") || "/";
}

const isCurrent = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/** Holds whether the phone menu is open; wraps the header so the button and the panel share it. */
export function MenuProvider({ children }: { children: ReactNode }) {
  // The page the menu was opened on: it counts as open only there, so any navigation closes it
  const [openOn, setOpenOn] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const path = useSitePath();
  const open = openOn === path;
  const close = useCallback((refocus = false) => {
    setOpenOn(null);
    if (refocus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(true); };
    // Back at desktop width the menu has no button to close it: close it now
    const wide = window.matchMedia("(min-width: 961px)");
    const onWide = () => { if (wide.matches) close(); };
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open, close]);

  return (
    <MenuContext.Provider value={{ open, toggle: () => setOpenOn(o => (o === path ? null : path)), close, button }}>
      {children}
    </MenuContext.Provider>
  );
}

function useMenu() {
  const menu = useContext(MenuContext);
  if (!menu) throw new Error("Menu parts must be inside <MenuProvider>");
  return menu;
}

/** The Menu / Close button, shown at phone width only (.t-mob). */
export function MenuButton({ menuLabel, closeLabel }: { menuLabel: string; closeLabel: string }) {
  const { open, toggle, button } = useMenu();
  return (
    <button ref={button} type="button" className="t-mob t-menubtn" aria-expanded={open} aria-controls={MENU_ID} onClick={toggle}>
      {open ? closeLabel : menuLabel}
    </button>
  );
}

/** The phone menu's panel; closes when one of its links is followed. */
export function MenuPanel({ label, children }: { label: string; children: ReactNode }) {
  const { open, close } = useMenu();
  return (
    <nav id={MENU_ID} className="t-mnav" aria-label={label} hidden={!open}
      onClick={e => { if ((e.target as HTMLElement).closest("a")) close(); }}>
      {children}
    </nav>
  );
}

/** Nav links that mark the current section (is-on, aria-current). */
export function NavLinks({ items, className }: { items: { href: string; label: string }[]; className: string }) {
  const path = useSitePath();
  return items.map(n => {
    const on = isCurrent(path, n.href);
    return (
      <Link key={n.href} href={n.href} className={on ? `${className} is-on` : className} aria-current={on ? "page" : undefined}>
        {n.label}
      </Link>
    );
  });
}
