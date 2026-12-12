"use client";
/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Newspaper, Plus } from "lucide-react";
import { contentApi, type Post, type PostStatus } from "@/lib/school-content-api";
import { formatDate } from "@/lib/format";
import { btnPrimary, ErrorBanner, errMsg } from "@/components/admin/ui";

export const POST_STATUS: Record<PostStatus, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-ink-100 text-ink-600" },
  pending: { label: "Waiting for review", cls: "bg-amber-100 text-amber-800" },
  published: { label: "Published", cls: "bg-brand-100 text-brand-700" },
  rejected: { label: "Needs changes", cls: "bg-red-100 text-red-700" },
};

export function PostStatusBadge({ status }: { status: PostStatus }) {
  const s = POST_STATUS[status];
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${s.cls}`}>{s.label}</span>;
}

type Filter = "all" | PostStatus;
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Waiting for review" },
  { id: "published", label: "Published" },
  { id: "draft", label: "Drafts" },
  { id: "rejected", label: "Needs changes" },
];

/** The school's news. Teachers see their own posts; the owner sees all and reviews. */
export default function NewsTab({ isOwner }: { isOwner: boolean }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");

  useEffect(() => {
    contentApi.posts
      .list({ status: filter === "all" ? undefined : filter })
      .then(res => { setPosts(res.data.posts); setPendingCount(res.data.pendingCount); setError(""); })
      .catch(err => setError(errMsg(err, "Failed to load the news")));
  }, [filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600 max-w-xl">
          {isOwner
            ? "News appears on your school's site. Teachers' posts wait for your review; yours are published when you choose."
            : "Write news for your school's site. The school's owner reviews your post before it appears."}
        </p>
        <Link href="/admin/school/news/new" className={btnPrimary}><Plus size={16} /> New post</Link>
      </div>

      {isOwner && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {FILTERS.map(f => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={`px-3 min-h-9 rounded-full text-sm font-bold border cursor-pointer ${filter === f.id ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-ink-200 text-ink-600 hover:text-ink-900"}`}>
              {f.label}{f.id === "pending" && pendingCount > 0 && ` (${pendingCount})`}
            </button>
          ))}
        </div>
      )}

      <ErrorBanner message={error} />

      {!posts ? (
        !error && <div className="h-40 bg-white rounded-2xl border border-ink-200 animate-pulse" />
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-200 p-10 text-center space-y-2">
          <Newspaper className="mx-auto text-ink-400" size={32} />
          <p className="text-sm text-ink-600">{filter === "all" ? "No posts yet." : "No posts here."}</p>
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-ink-200 divide-y divide-ink-100">
          {posts.map(p => (
            <li key={p._id}>
              <Link href={`/admin/school/news/${p._id}`} className="flex items-center gap-4 p-4 hover:bg-ink-50">
                {p.cover
                  ? <img src={p.cover.smallUrl} alt="" className="w-20 aspect-[16/9] object-cover rounded-lg shrink-0 bg-ink-100" />
                  : <span aria-hidden="true" className="w-20 aspect-[16/9] rounded-lg shrink-0 bg-ink-100 inline-flex items-center justify-center text-ink-400"><Newspaper size={18} /></span>}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900 truncate">{p.title}</p>
                  <p className="text-xs text-ink-600">
                    {isOwner && p.author && <>{p.author.firstName} {p.author.lastName} · </>}
                    {p.status === "published" && p.publishedAt ? `Published ${formatDate(p.publishedAt)}` : `Edited ${formatDate(p.updatedAt)}`}
                  </p>
                </div>
                <PostStatusBadge status={p.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
