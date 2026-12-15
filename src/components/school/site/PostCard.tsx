/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import type { PublicPost } from "@/lib/school-content-api";
import { formatSchoolDate } from "@/lib/format";

/** A news post in a grid: cover (if any), date, title and summary. */
export default function PostCard({ post, locale }: { post: PublicPost; locale: string }) {
  return (
    <Link className="t-card t-news" href={`/news/${post.slug}`}>
      {post.cover && <img className="t-cover" src={post.cover.smallUrl} alt="" loading="lazy" width={post.cover.width} height={post.cover.height} />}
      <div className="t-body">
        <div className="t-meta"><time dateTime={post.publishedAt}>{formatSchoolDate(post.publishedAt, locale)}</time></div>
        <h3 className="t-title">{post.title}</h3>
        {post.summary && <p className="t-text">{post.summary}</p>}
      </div>
    </Link>
  );
}
