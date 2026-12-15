/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getSitePost, getSitePosts, isNotFound, siteOrigin } from "@/lib/server-api";
import { formatSchoolDate } from "@/lib/format";
import SectionHead from "@/components/school/site/SectionHead";
import PostCard from "@/components/school/site/PostCard";

const MORE_NEWS = 3;

type Params = { params: Promise<{ subdomain: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { subdomain, slug } = await params;
  const r = await getSitePost(subdomain, slug);
  if (!r.ok) return {};
  const { post } = r.data;
  const origin = await siteOrigin();
  return {
    title: post.title,
    description: post.summary || undefined,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary || undefined,
      publishedTime: post.publishedAt,
      images: post.cover ? [{ url: `${origin}${post.cover.url}`, width: post.cover.width, height: post.cover.height }] : undefined,
    },
  };
}

export default async function SchoolPost({ params }: Params) {
  const { subdomain, slug } = await params;
  const [r, latest] = await Promise.all([getSitePost(subdomain, slug), getSitePosts(subdomain, 1)]);
  if (isNotFound(r)) notFound();
  if (!r.ok) return null;
  const { post } = r.data;
  const [t, locale] = await Promise.all([getTranslations("school"), getLocale()]);
  const author = post.author ? `${post.author.firstName} ${post.author.lastName}`.trim() : "";
  const more = latest.ok ? latest.data.posts.filter(p => p.slug !== post.slug).slice(0, MORE_NEWS) : [];

  return (
    <>
      <article className="t-wrap t-article">
        <Link className="t-back" href="/news"><span aria-hidden="true">←</span>&nbsp;{t("backToNews")}</Link>
        <h1 className="t-h1 t-arth1">{post.title}</h1>
        <div className="t-meta t-artmeta">
          <time dateTime={post.publishedAt}>{formatSchoolDate(post.publishedAt, locale)}</time>
          {author && <> · {t("by", { name: author })}</>}
        </div>
        {post.cover && (
          <img className="t-cover t-artcover" src={post.cover.url} alt="" width={post.cover.width} height={post.cover.height} />
        )}
        {/* Sanitized by the API: only the editor's tags, the school's own images, safe links */}
        <div className="t-prose" dangerouslySetInnerHTML={{ __html: post.contentHtml ?? "" }} />
      </article>
      {more.length > 0 && (
        <section className="t-sec t-wrap">
          <SectionHead title={t("moreNews")} href="/news" linkLabel={t("allNews")} />
          <div className="t-grid">{more.map(p => <PostCard key={p._id} post={p} locale={locale} />)}</div>
        </section>
      )}
    </>
  );
}
