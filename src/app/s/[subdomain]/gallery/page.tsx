import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSiteAlbums } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";
import AlbumCard from "@/components/school/site/AlbumCard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("gallery") };
}

export default async function SchoolGallery({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [r, T] = await Promise.all([getSiteAlbums(subdomain), siteTemplate(subdomain)]);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const { albums } = r.data;
  return (
    <>
      <T.PageHeader title={t("gallery")} lead={t("galleryLead")} />
      {albums.length > 0 && (
        <section className="t-sec t-wrap t-first">
          <div className="t-grid">{albums.map(a => <AlbumCard key={a._id} album={a} />)}</div>
        </section>
      )}
    </>
  );
}
