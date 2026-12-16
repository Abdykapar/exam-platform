"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import { useRef, useState } from "react";
import clsx from "clsx";
import { ImagePlus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ImageRef } from "@/lib/api";
import { contentApi, type UploadedImage } from "@/lib/school-content-api";
import { btnSecondary } from "@/components/admin/ui";
import ImageCropDialog from "./ImageCropDialog";

/** Formats browsers can usually crop; HEIC is let through for Safari. */
export const isImageFile = (f: File) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name);

/**
 * One image of a form (a post cover, an event cover, a portrait): choose, crop, upload.
 * The image is stored right away, but the form saves the reference.
 */
export default function ImagePicker({ label, value, purpose, aspect, maxWidth, round = false, onChange, onError }: {
  label: string;
  value: ImageRef | null;
  purpose: "post" | "event" | "staff";
  aspect: number;
  maxWidth: number;
  /** Shows the preview as a circle (portraits). */
  round?: boolean;
  onChange: (image: UploadedImage | null) => void;
  onError: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const t = useTranslations("schoolAdmin.images");
  const tc = useTranslations("schoolAdmin.common");

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!isImageFile(f)) return onError(tc("imageOnly"));
    setFile(f);
  };

  const upload = async (image: Blob) => {
    const res = await contentApi.uploadImage(purpose, image);
    onChange(res.data.image);
    setFile(null);
  };

  return (
    <div className="space-y-2">
      <span className="block text-[13px] font-bold text-ink-600">{label}</span>
      <div className={clsx("overflow-hidden border border-ink-200 bg-ink-50 flex items-center justify-center",
        round ? "w-28 h-28 rounded-full" : "w-full max-w-md rounded-xl")}
        style={round ? undefined : { aspectRatio: String(aspect) }}>
        {value
          ? <img src={round ? value.smallUrl : value.url} alt="" className="w-full h-full object-cover" />
          : <span className="text-xs text-ink-600 px-2 text-center">{t("noImage")}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/*,.heic,.heif" className="sr-only" tabIndex={-1}
          aria-label={t("uploadImage", { label })} onChange={pick} />
        <button type="button" className={btnSecondary} onClick={() => input.current?.click()}>
          <ImagePlus size={16} /> {value ? tc("replace") : tc("upload")}
        </button>
        {value && (
          <button type="button" className={btnSecondary} onClick={() => onChange(null)}>
            <Trash2 size={16} /> {tc("remove")}
          </button>
        )}
      </div>
      {file && (
        <ImageCropDialog file={file} title={t("cropImage", { label })} aspect={aspect} maxWidth={maxWidth}
          onCancel={() => setFile(null)} onDone={upload} />
      )}
    </div>
  );
}
