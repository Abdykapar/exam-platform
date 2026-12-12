/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { getSitePost, isNotFound, siteOrigin } from "@/lib/server-api";
import { formatSchoolDate } from "@/lib/format";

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
  const r = await getSitePost(subdomain, slug);
  if (isNotFound(r)) notFound();
  if (!r.ok) return null;
  const { post } = r.data;
  const [t, locale] = await Promise.all([getTranslations("school"), getLocale()]);
  const author = post.author ? `${post.author.firstName} ${post.author.lastName}`.trim() : "";

  return (
    <article className="card rounded-[20px] overflow-hidden max-w-3xl w-full mx-auto">
      {post.cover && (
        <img src={post.cover.url} alt="" width={post.cover.width} height={post.cover.height}
          className="w-full aspect-[16/9] object-cover bg-ink-100" />
      )}
      <div className="p-6 sm:p-10 flex flex-col gap-5">
        <Link href="/news" className="inline-flex items-center gap-1 text-sm font-bold self-start" style={{ color: "var(--school)" }}>
          <ArrowLeft size={15} aria-hidden="true" /> {t("backToNews")}
        </Link>
        <header className="flex flex-col gap-2">
          <h1 className="text-[28px] sm:text-[36px] font-extrabold tracking-tight leading-tight">{post.title}</h1>
          <p className="text-sm font-semibold text-ink-600">
            <time dateTime={post.publishedAt}>{formatSchoolDate(post.publishedAt, locale)}</time>
            {author && <> · {t("by", { name: author })}</>}
          </p>
        </header>
        {/* Sanitized by the API: only the editor's tags, the school's own images, safe links */}
        <div className="post-content" dangerouslySetInnerHTML={{ __html: post.contentHtml ?? "" }} />
      </div>
    </article>
  );
}
