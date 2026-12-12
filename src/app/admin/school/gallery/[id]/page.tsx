"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ExternalLink, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { contentApi, type Album, type AlbumPhoto } from "@/lib/school-content-api";
import { shrinkImage } from "@/lib/resize-image";
import { schoolUrl } from "@/lib/site";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";
import { isImageFile } from "@/components/school/admin/ImagePicker";

/** One photo: caption (saved when the field loses focus), move and delete. */
function PhotoTile({ photo, index, count, albumId, onMove, onDeleted, onError }: {
  photo: AlbumPhoto;
  index: number;
  count: number;
  albumId: string;
  onMove: (from: number, to: number) => void;
  onDeleted: () => void;
  onError: (m: string) => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [saved, setSaved] = useState(photo.caption);
  const [busy, setBusy] = useState(false);

  const saveCaption = async () => {
    if (caption.trim() === saved) return;
    try {
      const res = await contentApi.albums.setCaption(albumId, photo._id, caption);
      setSaved(res.data.photo.caption);
    } catch (err) {
      onError(errMsg(err, "Failed to save the caption"));
    }
  };

  const remove = async () => {
    if (!confirm("Delete this photo?")) return;
    setBusy(true);
    try {
      await contentApi.albums.removePhoto(albumId, photo._id);
      onDeleted();
    } catch (err) {
      onError(errMsg(err, "Failed to delete the photo"));
      setBusy(false);
    }
  };

  return (
    <li className={`bg-white rounded-xl border border-ink-200 overflow-hidden flex flex-col ${busy ? "opacity-50" : ""}`}>
      <img src={photo.image.smallUrl} alt="" className="w-full aspect-square object-cover bg-ink-100" />
      <div className="p-2 space-y-2">
        <input className={`${inputCls} text-sm`} value={caption} maxLength={300} placeholder="Caption"
          aria-label={`Caption for photo ${index + 1}`} onChange={e => setCaption(e.target.value)} onBlur={saveCaption} />
        <div className="flex items-center gap-1">
          <button type="button" className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg hover:bg-ink-100 disabled:opacity-30 cursor-pointer"
            disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label={`Move photo ${index + 1} earlier`}><ArrowLeft size={16} /></button>
          <button type="button" className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg hover:bg-ink-100 disabled:opacity-30 cursor-pointer"
            disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label={`Move photo ${index + 1} later`}><ArrowRight size={16} /></button>
          {index === 0 && <span className="text-[11px] font-bold text-brand-700 ml-1">Cover</span>}
          <button type="button" className="ml-auto min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg hover:bg-red-50 text-red-700 cursor-pointer"
            onClick={remove} disabled={busy} aria-label={`Delete photo ${index + 1}`}><Trash2 size={16} /></button>
        </div>
      </div>
    </li>
  );
}

/** Editing one album: name, description, and its photos. */
export default function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [album, setAlbum] = useState<Album | null>(null);
  const [subdomain, setSubdomain] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [savingInfo, setSavingInfo] = useState(false);
  const [savedInfo, setSavedInfo] = useState(false);
  const [error, setError] = useState("");

  const load = () =>
    contentApi.albums.get(id).then(res => setAlbum(res.data.album)).catch(err => setError(errMsg(err, "Failed to load the album")));

  useEffect(() => {
    Promise.all([contentApi.albums.get(id), api.schools.mine()])
      .then(([a, m]) => {
        setAlbum(a.data.album);
        setTitle(a.data.album.title);
        setDescription(a.data.album.description);
        setSubdomain(m.data.school?.subdomain ?? "");
      })
      .catch(err => setError(errMsg(err, "Failed to load the album")));
  }, [id]);

  const saveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInfo(true);
    setError("");
    try {
      await contentApi.albums.update(id, { title: title.trim(), description });
      setSavedInfo(true);
    } catch (err) {
      setError(errMsg(err, "Failed to save the album"));
    } finally {
      setSavingInfo(false);
    }
  };

  /** Uploads the chosen photos one after another, so a failure loses only that photo. */
  const addPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].filter(isImageFile);
    e.target.value = "";
    if (!files.length) return;
    setError("");
    const failed: string[] = [];
    setProgress({ done: 0, total: files.length });
    for (const [i, file] of files.entries()) {
      try {
        const res = await contentApi.albums.addPhoto(id, await shrinkImage(file), file.name);
        setAlbum(a => a && { ...a, photos: [...a.photos, res.data.photo] });
      } catch (err) {
        failed.push(`${file.name}: ${errMsg(err, "upload failed")}`);
        if (err instanceof Error && /up to \d+ photos/.test(err.message)) break;
      }
      setProgress({ done: i + 1, total: files.length });
    }
    setProgress(null);
    if (failed.length) setError(`Some photos were not added. ${failed.join("; ")}`);
  };

  const move = async (from: number, to: number) => {
    if (!album) return;
    const photos = [...album.photos];
    const [p] = photos.splice(from, 1);
    photos.splice(to, 0, p);
    setAlbum({ ...album, photos });
    try {
      await contentApi.albums.reorder(id, photos.map(x => x._id));
    } catch (err) {
      setError(errMsg(err, "Failed to change the order"));
      load();
    }
  };

  const removeAlbum = async () => {
    if (!album || !confirm(`Delete "${album.title}" and all ${album.photos.length} photos? This can't be undone.`)) return;
    try {
      await contentApi.albums.remove(id);
      router.push("/admin/school?tab=gallery");
    } catch (err) {
      setError(errMsg(err, "Failed to delete the album"));
    }
  };

  const back = (
    <Link href="/admin/school?tab=gallery" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-brand-600">
      <ChevronLeft size={15} /> Gallery
    </Link>
  );

  if (!album) return <div className="space-y-4">{back}{error ? <ErrorBanner message={error} /> : <div className="h-96 bg-white rounded-2xl border border-ink-200 animate-pulse" />}</div>;

  return (
    <div className="space-y-5">
      <div>
        {back}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink-900">{album.title}</h1>
          {album.photos.length > 0 && subdomain && (
            <a href={`${schoolUrl(subdomain)}/gallery/${album._id}`} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
              <ExternalLink size={15} /> View on site
            </a>
          )}
        </div>
      </div>

      <ErrorBanner message={error} />

      <form onSubmit={saveInfo} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
        <Field label="Album name">
          <input className={inputCls} value={title} onChange={e => { setTitle(e.target.value); setSavedInfo(false); }} required maxLength={120} />
        </Field>
        <Field label="Description (optional)">
          <textarea className={`${inputCls} min-h-20`} value={description} maxLength={1000}
            onChange={e => { setDescription(e.target.value); setSavedInfo(false); }} />
        </Field>
        <div className="flex items-center gap-3">
          <button type="submit" className={btnPrimary} disabled={savingInfo}>{savingInfo && <Loader2 size={16} className="animate-spin" />} Save</button>
          {savedInfo && <span className="flex items-center gap-1 text-sm text-brand-600"><Check size={15} /> Saved</span>}
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-ink-900">Photos ({album.photos.length})</h2>
          <input ref={input} type="file" accept="image/*,.heic,.heif" multiple className="sr-only" tabIndex={-1} aria-label="Add photos" onChange={addPhotos} />
          <button type="button" className={btnPrimary} disabled={!!progress} onClick={() => input.current?.click()}>
            {progress ? <><Loader2 size={16} className="animate-spin" /> Uploading {progress.done + 1} of {progress.total}…</> : <><ImagePlus size={16} /> Add photos</>}
          </button>
        </div>
        {album.photos.length === 0 ? (
          <p className="bg-white rounded-2xl border border-ink-200 p-8 text-center text-sm text-ink-600">
            Add photos to show this album on your school&apos;s site. You can choose several at once.
          </p>
        ) : (
          <ul className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {album.photos.map((p, i) => (
              <PhotoTile key={p._id} photo={p} index={i} count={album.photos.length} albumId={id} onMove={move} onError={setError}
                onDeleted={() => setAlbum(a => a && { ...a, photos: a.photos.filter(x => x._id !== p._id) })} />
            ))}
          </ul>
        )}
      </section>

      <div className="pt-2">
        <button type="button" className={`${btnSecondary} text-red-700`} onClick={removeAlbum}><Trash2 size={16} /> Delete album</button>
      </div>
    </div>
  );
}
