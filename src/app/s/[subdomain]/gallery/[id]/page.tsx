import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { getSiteAlbum, isNotFound, siteOrigin } from "@/lib/server-api";
import PhotoGrid from "@/components/school/site/PhotoGrid";

type Params = { params: Promise<{ subdomain: string; id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { subdomain, id } = await params;
  const r = await getSiteAlbum(subdomain, id);
  if (!r.ok) return {};
  const { album } = r.data;
  const cover = album.photos[0]?.image;
  return {
    title: album.title,
    description: album.description || undefined,
    openGraph: cover ? { images: [{ url: `${await siteOrigin()}${cover.url}`, width: cover.width, height: cover.height }] } : undefined,
  };
}

export default async function SchoolAlbum({ params }: Params) {
  const { subdomain, id } = await params;
  const r = await getSiteAlbum(subdomain, id);
  if (isNotFound(r)) notFound();
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const { album } = r.data;
  return (
    <section className="flex flex-col gap-5">
      <Link href="/gallery" className="inline-flex items-center gap-1 text-sm font-bold self-start" style={{ color: "var(--school)" }}>
        <ArrowLeft size={15} aria-hidden="true" /> {t("backToGallery")}
      </Link>
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight">{album.title}</h1>
        <p className="text-sm font-semibold text-ink-600 mt-1">{t("photos", { count: album.photos.length })}</p>
        {album.description && <p className="text-[15px] text-ink-900 whitespace-pre-line mt-3 max-w-3xl">{album.description}</p>}
      </div>
      <PhotoGrid photos={album.photos} />
    </section>
  );
}
