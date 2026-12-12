"use client";
/* eslint-disable @next/next/no-img-element -- uploads are already resized WebP that Caddy serves */
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { api, type School, type SchoolImageField } from "@/lib/api";
import { btnSecondary, ErrorBanner, errMsg } from "@/components/admin/ui";
import SchoolLogo from "@/components/school/SchoolLogo";
import ImageCropDialog from "./ImageCropDialog";

/** Cover banners are 3:1 (1920×640). */
const COVER_ASPECT = 3;

const SPEC: Record<SchoolImageField, { label: string; hint: string; aspect: number; maxWidth: number }> = {
  logo: { label: "Logo", hint: "Square, shown next to the school's name. Replaces the emoji.", aspect: 1, maxWidth: 512 },
  cover: { label: "Cover photo", hint: "Wide banner at the top of the school's home page.", aspect: COVER_ASPECT, maxWidth: 1920 },
};

const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0);

/** Logo and cover. Unlike the profile form, these save as soon as they're uploaded or removed. */
export default function ImagesSection({ school, onSaved }: { school: School; onSaved: (s: School) => void }) {
  const [editing, setEditing] = useState<{ field: SchoolImageField; file: File } | null>(null);
  const [removing, setRemoving] = useState<SchoolImageField | null>(null);
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null);
  const [error, setError] = useState("");
  const inputs = { logo: useRef<HTMLInputElement>(null), cover: useRef<HTMLInputElement>(null) };

  const loadUsage = () => api.schools.storage().then(r => setUsage(r.data)).catch(() => undefined);
  useEffect(() => { loadUsage(); }, []);

  const pick = (field: SchoolImageField, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // choosing the same file again should reopen the dialog
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
      setError("Choose an image file (JPEG, PNG or WebP).");
      return;
    }
    setEditing({ field, file });
  };

  const upload = async (field: SchoolImageField, image: Blob) => {
    const res = await api.schools.setImage(field, image);
    onSaved(res.data.school);
    setEditing(null);
    loadUsage();
  };

  const remove = async (field: SchoolImageField) => {
    if (!confirm(`Remove the ${SPEC[field].label.toLowerCase()}?`)) return;
    setError("");
    setRemoving(field);
    try {
      const res = await api.schools.removeImage(field);
      onSaved(res.data.school);
      loadUsage();
    } catch (err) {
      setError(errMsg(err, "Failed to remove the image"));
    } finally {
      setRemoving(null);
    }
  };

  const controls = (field: SchoolImageField) => (
    <div className="flex flex-wrap gap-2">
      <input ref={inputs[field]} type="file" accept="image/*,.heic,.heif" className="sr-only" tabIndex={-1}
        aria-label={`Upload ${SPEC[field].label.toLowerCase()}`} onChange={e => pick(field, e)} />
      <button type="button" className={btnSecondary} onClick={() => inputs[field].current?.click()}>
        <ImagePlus size={16} /> {school[field] ? "Replace" : "Upload"}
      </button>
      {school[field] && (
        <button type="button" className={btnSecondary} disabled={removing === field} onClick={() => remove(field)}>
          {removing === field ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} Remove
        </button>
      )}
    </div>
  );

  return (
    <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-6" aria-labelledby="images-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="images-title" className="text-lg font-extrabold text-ink-900">Logo and cover</h2>
        {usage && (
          <span className="text-xs font-semibold text-ink-600">
            Storage: {mb(usage.used)} MB of {mb(usage.quota)} MB used
          </span>
        )}
      </div>
      <ErrorBanner message={error} />

      <div className="flex flex-wrap items-center gap-5">
        <SchoolLogo school={school} large className="w-24 h-24 rounded-2xl border border-ink-200 text-5xl" />
        <div className="space-y-2 min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900">{SPEC.logo.label}</p>
          <p className="text-sm text-ink-600">{SPEC.logo.hint}</p>
          {controls("logo")}
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold text-ink-900">{SPEC.cover.label}</p>
          <p className="text-sm text-ink-600">{SPEC.cover.hint}</p>
        </div>
        <div className="aspect-[3/1] rounded-xl border border-ink-200 overflow-hidden bg-ink-50 flex items-center justify-center"
          style={school.cover ? undefined : { background: `linear-gradient(135deg, ${school.primaryColor}22, ${school.primaryColor}55)` }}>
          {school.cover
            ? <img src={school.cover.url} alt="" className="w-full h-full object-cover" />
            : <span className="text-sm text-ink-600">No cover photo</span>}
        </div>
        {controls("cover")}
      </div>

      {editing && (
        <ImageCropDialog
          file={editing.file}
          title={`Crop the ${SPEC[editing.field].label.toLowerCase()}`}
          aspect={SPEC[editing.field].aspect}
          maxWidth={SPEC[editing.field].maxWidth}
          transparent={editing.field === "logo"}
          onCancel={() => setEditing(null)}
          onDone={image => upload(editing.field, image)}
        />
      )}
    </section>
  );
}
