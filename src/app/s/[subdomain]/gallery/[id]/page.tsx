import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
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
    <section className="t-wrap t-albumpage">
      <Link className="t-back" href="/gallery"><span aria-hidden="true">←</span>&nbsp;{t("backToGallery")}</Link>
      <h1 className="t-h1 t-arth1">{album.title}</h1>
      <div className="t-meta t-artmeta">{t("photos", { count: album.photos.length })}</div>
      {album.description && <p className="t-text t-desc">{album.description}</p>}
      <PhotoGrid photos={album.photos} />
    </section>
  );
}
