"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Images, Loader2, Plus } from "lucide-react";
import { contentApi, type AlbumSummary } from "@/lib/school-content-api";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, inputCls } from "@/components/admin/ui";

/** Photo albums on the school's site. Owner only. */
export default function GalleryTab() {
  const router = useRouter();
  const [albums, setAlbums] = useState<AlbumSummary[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    contentApi.albums.list().then(res => setAlbums(res.data.albums)).catch(err => setError(errMsg(err, "Failed to load albums")));
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await contentApi.albums.create({ title: title.trim() });
      router.push(`/admin/school/gallery/${res.data.album._id}`);
    } catch (err) {
      setError(errMsg(err, "Failed to create the album"));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600 max-w-xl">Albums appear on your school&apos;s site once they have photos.</p>
        {!creating && <button type="button" className={btnPrimary} onClick={() => setCreating(true)}><Plus size={16} /> New album</button>}
      </div>
      {creating && (
        <form onSubmit={create} className="bg-white rounded-2xl border border-ink-200 p-4 flex flex-wrap gap-2">
          <input className={`${inputCls} flex-1 min-w-56`} value={title} onChange={e => setTitle(e.target.value)}
            placeholder="Album name, e.g. Graduation 2026" required maxLength={120} autoFocus aria-label="Album name" />
          <button type="submit" className={btnPrimary} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} Create</button>
          <button type="button" className={btnSecondary} onClick={() => setCreating(false)}>Cancel</button>
        </form>
      )}
      <ErrorBanner message={error} />
      {!albums ? (
        !error && <div className="h-40 bg-white rounded-2xl border border-ink-200 animate-pulse" />
      ) : albums.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-200 p-10 text-center space-y-2">
          <Images className="mx-auto text-ink-400" size={32} />
          <p className="text-sm text-ink-600">No albums yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map(a => (
            <Link key={a._id} href={`/admin/school/gallery/${a._id}`} className="bg-white rounded-2xl border border-ink-200 overflow-hidden hover:shadow-md transition-shadow">
              {a.cover
                ? <img src={a.cover.smallUrl} alt="" className="w-full aspect-[4/3] object-cover bg-ink-100" />
                : <div className="w-full aspect-[4/3] bg-ink-50 flex items-center justify-center text-ink-400"><Images size={32} /></div>}
              <div className="p-4">
                <p className="font-bold text-ink-900">{a.title}</p>
                <p className="text-xs text-ink-600">{a.photoCount === 1 ? "1 photo" : `${a.photoCount} photos`}{a.photoCount === 0 && " · not shown on the site"}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
