"use client";
import { useCallback, useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api";
import { btnPrimary, btnSecondary, errMsg } from "@/components/admin/ui";

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("unreadable"));
    img.src = src;
  });
}

/** Draws the chosen area at most `maxWidth` wide. PNG keeps a logo's transparency; covers are JPEG. */
async function cropToBlob(src: string, area: Area, maxWidth: number, type: "image/png" | "image/jpeg") {
  const img = await loadImage(src);
  const width = Math.min(maxWidth, Math.round(area.width));
  const height = Math.round(width * (area.height / area.width));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, width, height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error("no blob"))), type, 0.9));
}

/** Lets the owner pick the part of a photo to use, at a fixed aspect ratio, before it uploads. */
export default function ImageCropDialog({ file, title, aspect, maxWidth, transparent = false, onCancel, onDone }: {
  file: File;
  title: string;
  aspect: number;
  maxWidth: number;
  /** Save as PNG so transparent areas (e.g. in a logo) stay transparent; otherwise JPEG. */
  transparent?: boolean;
  onCancel: () => void;
  /** Uploads the cropped image; the dialog shows progress until it settles. */
  onDone: (image: Blob) => Promise<void>;
}) {
  const [src, setSrc] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = useTranslations("schoolAdmin.crop");
  const tc = useTranslations("schoolAdmin.common");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    let current = true;
    // Browsers that can't show the format (e.g. HEIC outside Safari) fail here. A run that was
    // cleaned up (its URL revoked) must not report its own failure.
    loadImage(url).then(
      () => current && setSrc(url),
      () => current && setError(t("unreadable")),
    );
    return () => {
      current = false;
      URL.revokeObjectURL(url);
    };
  }, [file, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const onCropComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), []);

  const save = async () => {
    if (!area) return;
    setBusy(true);
    setError("");
    try {
      const blob = await cropToBlob(src, area, maxWidth, transparent ? "image/png" : "image/jpeg");
      await onDone(blob);
    } catch (err) {
      setError(err instanceof ApiError ? errMsg(err, tc("uploadImageFailed")) : t("processFailed"));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-ink-900/60 flex items-center justify-center p-4" onClick={() => !busy && onCancel()}>
      <div role="dialog" aria-modal="true" aria-labelledby="crop-title" onClick={e => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-2xl flex flex-col overflow-hidden">
        <div className="flex justify-between items-center px-5 py-4 border-b border-ink-200">
          <h2 id="crop-title" className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onCancel} disabled={busy} aria-label={t("close")}
            className="min-h-11 min-w-11 inline-flex items-center justify-center -mr-2 cursor-pointer"><X size={22} /></button>
        </div>
        <div className="relative h-[min(60vh,420px)] bg-ink-900">
          {src && !error && (
            <Cropper image={src} crop={crop} zoom={zoom} aspect={aspect} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} />
          )}
        </div>
        <div className="p-5 flex flex-col gap-4">
          <label className="flex items-center gap-3 text-sm font-semibold text-ink-900">
            {t("zoom")}
            <input type="range" min={1} max={4} step={0.05} value={zoom} onChange={e => setZoom(Number(e.target.value))}
              className="flex-1 accent-brand-600" disabled={!!error} />
          </label>
          {error && <p role="alert" className="text-sm text-[#9A3412]">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" className={btnSecondary} onClick={onCancel} disabled={busy}>{tc("cancel")}</button>
            <button type="button" className={btnPrimary} onClick={save} disabled={busy || !area || !!error}>
              {busy && <Loader2 size={16} className="animate-spin" />} {tc("save")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
