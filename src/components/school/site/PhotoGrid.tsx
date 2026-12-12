"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { AlbumPhoto } from "@/lib/school-content-api";

/** An album's photos as thumbnails; one opens full-screen, with arrows and the keyboard to move. */
export default function PhotoGrid({ photos }: { photos: AlbumPhoto[] }) {
  const t = useTranslations("school");
  const [open, setOpen] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpen(null);
    opener.current?.focus();
  }, []);
  const move = useCallback((by: number) => setOpen(i => (i === null ? i : (i + by + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (open === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") move(1);
      else if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, move]);

  const current = open === null ? null : photos[open];

  return (
    <>
      <ul className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p._id}>
            <button type="button" className="block w-full rounded-xl overflow-hidden bg-ink-100 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2"
              aria-label={p.caption || t("openPhoto", { n: i + 1 })}
              onClick={e => { opener.current = e.currentTarget; setOpen(i); }}>
              <img src={p.image.smallUrl} alt="" loading="lazy" className="w-full aspect-square object-cover hover:scale-[1.03] transition-transform" />
            </button>
          </li>
        ))}
      </ul>

      {current && open !== null && (
        <div role="dialog" aria-modal="true" aria-label={t("photoOf", { n: open + 1, total: photos.length })}
          className="fixed inset-0 z-[70] bg-black/90 flex flex-col" onClick={close}>
          <div className="flex items-center justify-between p-3 text-white">
            <span className="text-sm font-semibold">{t("photoOf", { n: open + 1, total: photos.length })}</span>
            <button ref={closeRef} type="button" onClick={close} aria-label={t("close")}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer">
              <X size={24} />
            </button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center px-2 sm:px-16 relative">
            <img src={current.image.url} alt={current.caption} width={current.image.width} height={current.image.height}
              className="max-w-full max-h-full object-contain" onClick={e => e.stopPropagation()} />
            {photos.length > 1 && (
              <>
                <button type="button" aria-label={t("previous")} onClick={e => { e.stopPropagation(); move(-1); }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 min-h-12 min-w-12 inline-flex items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer">
                  <ChevronLeft size={28} />
                </button>
                <button type="button" aria-label={t("next")} onClick={e => { e.stopPropagation(); move(1); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-12 min-w-12 inline-flex items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer">
                  <ChevronRight size={28} />
                </button>
              </>
            )}
          </div>
          <p className="min-h-14 p-4 text-center text-white text-[15px]" onClick={e => e.stopPropagation()}>{current.caption}</p>
        </div>
      )}
    </>
  );
}
