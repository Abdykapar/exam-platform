"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Check, ChevronLeft, ExternalLink, Loader2, Send, Trash2, Undo2 } from "lucide-react";
import { api, type ImageRef, type MySchool } from "@/lib/api";
import { contentApi, type Post, type PostInput } from "@/lib/school-content-api";
import { schoolUrl } from "@/lib/site";
import { formatDateTime } from "@/lib/format";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";
import RichTextEditor from "@/components/school/admin/RichTextEditor";
import ImagePicker from "@/components/school/admin/ImagePicker";
import { PostStatusBadge } from "@/components/school/admin/NewsTab";

type Form = { title: string; excerpt: string; contentHtml: string; cover: (ImageRef & { upload?: string }) | null };
type Action = "save" | "submit" | "publish" | "reject" | "unpublish" | "delete";

const toForm = (p: Post | null): Form => ({
  title: p?.title ?? "",
  excerpt: p?.excerpt ?? "",
  contentHtml: p?.contentHtml ?? "",
  cover: p?.cover ?? null,
});

/** Writing and reviewing one news post. "new" creates a post on the first save. */
export default function PostEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const isNew = id === "new";
  const router = useRouter();
  const [mine, setMine] = useState<MySchool | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [form, setForm] = useState<Form>(toForm(null));
  const [coverChanged, setCoverChanged] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    Promise.all([api.schools.mine(), isNew ? Promise.resolve(null) : contentApi.posts.get(id)])
      .then(([m, p]) => {
        setMine(m.data);
        if (p) { setPost(p.data.post); setForm(toForm(p.data.post)); }
        setLoaded(true);
      })
      .catch(err => setError(errMsg(err, "Failed to load the post")));
  }, [id, isNew]);

  // Unsaved changes: ask before the tab closes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setDirty(true);
    setNotice("");
    setForm(f => ({ ...f, [key]: value }));
  };

  const isOwner = mine?.membership?.role === "owner";
  const status = post?.status ?? "draft";

  /** Saves the form; returns the saved post. */
  const save = async (): Promise<Post> => {
    if (!form.title.trim()) throw new Error("Give the post a title");
    const body: PostInput = { title: form.title.trim(), excerpt: form.excerpt, contentHtml: form.contentHtml };
    if (coverChanged || !post) body.cover = form.cover?.upload ?? null;
    const res = post
      ? await contentApi.posts.update(post._id, body)
      : await contentApi.posts.create({ ...body, title: body.title! });
    setPost(res.data.post);
    setCoverChanged(false);
    setDirty(false);
    // Give the new post its own address without a navigation, which would remount this page
    if (!post) window.history.replaceState(null, "", `/admin/school/news/${res.data.post._id}`);
    return res.data.post;
  };

  const run = async (action: Action) => {
    setBusy(action);
    setError("");
    setNotice("");
    try {
      if (action === "delete") {
        if (!post || !confirm("Delete this post? This can't be undone.")) return;
        await contentApi.posts.remove(post._id);
        setDirty(false);
        router.push("/admin/school?tab=news");
        return;
      }
      if (action === "unpublish" && !confirm("Take this post off the site? It becomes a draft.")) return;
      const saved = action === "unpublish" || action === "reject" ? post! : await save();
      const done = {
        save: async () => ({ data: { post: saved } }),
        submit: () => contentApi.posts.submit(saved._id),
        publish: () => contentApi.posts.publish(saved._id),
        reject: () => contentApi.posts.reject(saved._id, note.trim()),
        unpublish: () => contentApi.posts.unpublish(saved._id),
      }[action];
      const res = await done();
      setPost(res.data.post);
      setRejecting(false);
      setNote("");
      setNotice({
        save: "Saved",
        submit: "Sent for review. The school's owner will be notified.",
        publish: "Published on your school's site",
        reject: "Sent back to the author with your note",
        unpublish: "Taken off the site",
      }[action]);
    } catch (err) {
      setError(errMsg(err, "Something went wrong"));
    } finally {
      setBusy(null);
    }
  };

  const back = (
    <Link href="/admin/school?tab=news" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-brand-600">
      <ChevronLeft size={15} /> News
    </Link>
  );

  if (!loaded) {
    return <div className="space-y-4">{back}{error ? <ErrorBanner message={error} /> : <div className="h-96 bg-white rounded-2xl border border-ink-200 animate-pulse" />}</div>;
  }

  const subdomain = mine?.school?.subdomain;
  const spinner = (a: Action) => busy === a && <Loader2 size={16} className="animate-spin" />;
  const authorName = post?.author ? `${post.author.firstName} ${post.author.lastName}` : "";

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        {back}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink-900">{isNew && !post ? "New post" : "Edit post"}</h1>
          <div className="flex items-center gap-2">
            <PostStatusBadge status={status} />
            {status === "published" && post && subdomain && (
              <a href={`${schoolUrl(subdomain)}/news/${post.slug}`} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
                <ExternalLink size={15} /> View on site
              </a>
            )}
          </div>
        </div>
        {post && (
          <p className="text-sm text-ink-600 mt-1">
            {isOwner && authorName && <>By {authorName} · </>}
            Last saved {formatDateTime(post.updatedAt)}
          </p>
        )}
      </div>

      {status === "rejected" && post?.reviewNote && (
        <div className="px-4 py-3 border rounded-xl text-sm bg-red-50 border-red-200 text-red-800">
          <p className="font-bold">Sent back for changes</p>
          <p className="whitespace-pre-line mt-1">{post.reviewNote}</p>
        </div>
      )}
      {status === "published" && !isOwner && (
        <p className="px-4 py-3 border rounded-xl text-sm bg-amber-50 border-amber-200 text-amber-800">
          This post is on the site. If you save changes, it is taken off the site until the owner approves it again.
        </p>
      )}
      {status === "pending" && !isOwner && (
        <p className="px-4 py-3 border rounded-xl text-sm bg-amber-50 border-amber-200 text-amber-800">
          Waiting for the owner&apos;s review. You can still make changes.
        </p>
      )}

      <ErrorBanner message={error} />

      <div className="bg-white rounded-2xl border border-ink-200 p-6 space-y-5">
        <Field label="Title">
          <input className={`${inputCls} text-lg font-bold`} value={form.title} maxLength={200} required
            onChange={e => set("title", e.target.value)} placeholder="What happened?" />
        </Field>
        <ImagePicker label="Cover photo" value={form.cover} purpose="post" aspect={16 / 9} maxWidth={1920}
          onChange={img => { set("cover", img); setCoverChanged(true); }} onError={setError} />
        <div className="space-y-1.5">
          <span className="block text-[13px] font-bold text-ink-600">Text</span>
          <RichTextEditor key={post?._id ?? "new"} label="Post text" initialHtml={form.contentHtml}
            onChange={html => set("contentHtml", html)} onError={setError} />
        </div>
        <Field label="Short summary (optional)" hint="Shown in news lists. Leave empty to use the start of the text.">
          <textarea className={`${inputCls} min-h-20`} value={form.excerpt} maxLength={300}
            onChange={e => set("excerpt", e.target.value)} />
        </Field>
      </div>

      {rejecting && (
        <div className="bg-white rounded-2xl border border-ink-200 p-5 space-y-3">
          <Field label="What should the author change?">
            <textarea className={`${inputCls} min-h-24`} value={note} maxLength={500} autoFocus
              onChange={e => setNote(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <button type="button" className={btnPrimary} disabled={!note.trim() || !!busy} onClick={() => run("reject")}>
              {spinner("reject")} Send back
            </button>
            <button type="button" className={btnSecondary} onClick={() => setRejecting(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 sticky bottom-0 bg-ink-50/95 py-3 -mx-1 px-1">
        {isOwner ? (
          <>
            {status !== "published" && (
              <button type="button" className={btnPrimary} disabled={!!busy} onClick={() => run("publish")}>
                {spinner("publish") || <Check size={16} />} Publish
              </button>
            )}
            <button type="button" className={status === "published" ? btnPrimary : btnSecondary} disabled={!!busy} onClick={() => run("save")}>
              {spinner("save")} {status === "published" ? "Save changes" : status === "draft" ? "Save draft" : "Save"}
            </button>
            {/* Only teachers' posts wait for review: the owner publishes their own */}
            {status === "pending" && !rejecting && (
              <button type="button" className={btnSecondary} disabled={!!busy} onClick={() => setRejecting(true)}>
                <Undo2 size={16} /> Send back
              </button>
            )}
            {status === "published" && (
              <button type="button" className={btnSecondary} disabled={!!busy} onClick={() => run("unpublish")}>
                {spinner("unpublish")} Unpublish
              </button>
            )}
          </>
        ) : (
          <>
            {(status === "draft" || status === "rejected") && (
              <button type="button" className={btnPrimary} disabled={!!busy} onClick={() => run("submit")}>
                {spinner("submit") || <Send size={16} />} Send for review
              </button>
            )}
            <button type="button" className={status === "draft" || status === "rejected" ? btnSecondary : btnPrimary}
              disabled={!!busy} onClick={() => run("save")}>
              {spinner("save")} {status === "draft" || status === "rejected" ? "Save draft" : "Save changes"}
            </button>
            {status === "published" && (
              <button type="button" className={btnSecondary} disabled={!!busy} onClick={() => run("unpublish")}>
                {spinner("unpublish")} Unpublish
              </button>
            )}
          </>
        )}
        {post && (
          <button type="button" className={`${btnSecondary} ml-auto text-red-700`} disabled={!!busy} onClick={() => run("delete")}>
            {spinner("delete") || <Trash2 size={16} />} Delete
          </button>
        )}
        {notice && <span role="status" className="flex items-center gap-1 text-sm text-brand-700 font-semibold"><Check size={15} /> {notice}</span>}
      </div>
    </div>
  );
}
