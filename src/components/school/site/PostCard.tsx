/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import type { PublicPost } from "@/lib/school-content-api";
import { formatSchoolDate } from "@/lib/format";

/** A news post in a list: cover, date, title and summary. */
export default function PostCard({ post, locale }: { post: PublicPost; locale: string }) {
  return (
    <Link href={`/news/${post.slug}`} className="card rounded-[20px] overflow-hidden flex flex-col hover:shadow-md transition-shadow group">
      {post.cover
        ? <img src={post.cover.smallUrl} alt="" loading="lazy" className="w-full aspect-[16/9] object-cover bg-ink-100" />
        : <div aria-hidden="true" className="w-full aspect-[16/9]" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--school) 15%, white), color-mix(in srgb, var(--school) 35%, white))" }} />}
      <div className="p-5 flex flex-col gap-2 flex-1">
        <time dateTime={post.publishedAt} className="text-xs font-bold text-ink-600">{formatSchoolDate(post.publishedAt, locale)}</time>
        <h3 className="text-lg font-extrabold leading-snug group-hover:underline">{post.title}</h3>
        {post.summary && <p className="text-sm text-ink-600 line-clamp-3">{post.summary}</p>}
      </div>
    </Link>
  );
}
