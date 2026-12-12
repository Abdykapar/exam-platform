/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getSiteAlbums } from "@/lib/server-api";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("gallery") };
}

export default async function SchoolGallery({ params }: { params: Promise<{ subdomain: string }> }) {
  const r = await getSiteAlbums((await params).subdomain);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const { albums } = r.data;
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight">{t("gallery")}</h1>
        <p className="text-sm text-ink-600 mt-1">{t("galleryLead")}</p>
      </div>
      {albums.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map(a => (
            <Link key={a._id} href={`/gallery/${a._id}`} className="card rounded-[20px] overflow-hidden group hover:shadow-md transition-shadow">
              {a.cover && <img src={a.cover.smallUrl} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover bg-ink-100" />}
              <div className="p-4">
                <h2 className="text-lg font-extrabold group-hover:underline">{a.title}</h2>
                <p className="text-sm font-semibold text-ink-600">{t("photos", { count: a.photoCount })}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="card p-6 text-sm text-ink-600">{t("noAlbums")}</p>
      )}
    </section>
  );
}
