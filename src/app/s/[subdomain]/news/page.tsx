import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getSitePosts, pageParam } from "@/lib/server-api";
import PostCard from "@/components/school/site/PostCard";
import Pager from "@/components/school/site/Pager";

type Props = { params: Promise<{ subdomain: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("news") };
}

export default async function SchoolNews({ params, searchParams }: Props) {
  const r = await getSitePosts((await params).subdomain, pageParam((await searchParams).page));
  if (!r.ok) return null; // the layout shows the error or 404
  const [t, locale] = await Promise.all([getTranslations("school"), getLocale()]);
  const { posts, page, pages } = r.data;
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight">{t("news")}</h1>
        <p className="text-sm text-ink-600 mt-1">{t("newsLead")}</p>
      </div>
      {posts.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map(p => <PostCard key={p._id} post={p} locale={locale} />)}
        </div>
      ) : (
        <p className="card p-6 text-sm text-ink-600">{t("noNews")}</p>
      )}
      <Pager page={page} pages={pages} path="/news" />
    </section>
  );
}
