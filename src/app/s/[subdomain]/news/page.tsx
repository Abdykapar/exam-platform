import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getSitePosts, pageParam } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";
import PostCard from "@/components/school/site/PostCard";
import Pager from "@/components/school/site/Pager";

type Props = { params: Promise<{ subdomain: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("news") };
}

export default async function SchoolNews({ params, searchParams }: Props) {
  const { subdomain } = await params;
  const [r, T] = await Promise.all([getSitePosts(subdomain, pageParam((await searchParams).page)), siteTemplate(subdomain)]);
  if (!r.ok) return null; // the layout shows the error or 404
  const [t, locale] = await Promise.all([getTranslations("school"), getLocale()]);
  const { posts, page, pages } = r.data;
  return (
    <>
      <T.PageHeader title={t("news")} lead={t("newsLead")} />
      {posts.length > 0 && (
        <section className="t-sec t-wrap t-first">
          <div className="t-grid">{posts.map(p => <PostCard key={p._id} post={p} locale={locale} />)}</div>
          <Pager page={page} pages={pages} path="/news" />
        </section>
      )}
    </>
  );
}
