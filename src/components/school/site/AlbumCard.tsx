/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { AlbumSummary } from "@/lib/school-content-api";

/** An album in the gallery: its first photo with the photo count on it, and the title. */
export default async function AlbumCard({ album }: { album: AlbumSummary }) {
  const t = await getTranslations("school");
  return (
    <Link className="t-card t-album" href={`/gallery/${album._id}`}>
      <div className="t-coverwrap">
        {album.cover && <img className="t-cover" src={album.cover.smallUrl} alt="" loading="lazy" width={album.cover.width} height={album.cover.height} />}
        <span className="t-count">{t("photos", { count: album.photoCount })}</span>
      </div>
      <div className="t-body"><h3 className="t-title">{album.title}</h3></div>
    </Link>
  );
}
