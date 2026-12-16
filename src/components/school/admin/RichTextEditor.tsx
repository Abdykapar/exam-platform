"use client";
import { useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import clsx from "clsx";
import {
  Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Minus, Quote, Redo2,
  Strikethrough, Underline, Undo2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { contentApi } from "@/lib/school-content-api";
import { shrinkImage } from "@/lib/resize-image";
import { errMsg } from "@/components/admin/ui";
import { isImageFile } from "./ImagePicker";

function ToolButton({ label, active = false, disabled = false, onClick, children }: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled}
      onMouseDown={e => e.preventDefault()} // keep the text selection
      onClick={onClick}
      className={clsx("min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-default",
        active ? "bg-brand-100 text-brand-700" : "text-ink-900 hover:bg-ink-100")}>
      {children}
    </button>
  );
}

function Toolbar({ editor, onError }: { editor: Editor; onError: (m: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const t = useTranslations("schoolAdmin.editor");
  const tc = useTranslations("schoolAdmin.common");
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  const setLink = () => {
    const current = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt(t("linkPrompt"), current ?? "https://");
    if (url === null) return;
    const href = url.trim();
    if (!href || href === "https://") return chain().extendMarkRange("link").unsetLink().run();
    const full = /^(https?:|mailto:|tel:)/i.test(href) ? href : `https://${href}`;
    chain().extendMarkRange("link").setLink({ href: full }).run();
  };

  const addImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isImageFile(file)) return onError(tc("imageOnly"));
    setUploading(true);
    try {
      const res = await contentApi.uploadImage("post", await shrinkImage(file), file.name);
      chain().setImage({ src: res.data.image.url, alt: "" }).run();
    } catch (err) {
      onError(errMsg(err, tc("uploadImageFailed")));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div role="toolbar" aria-label={t("toolbar")} className="flex flex-wrap items-center gap-0.5 p-1.5 border-b border-ink-200 bg-ink-50 rounded-t-xl sticky top-0 z-10">
      <ToolButton label={t("heading")} active={s.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}><Heading2 size={18} /></ToolButton>
      <ToolButton label={t("subheading")} active={s.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}><Heading3 size={18} /></ToolButton>
      <span className="w-px h-6 bg-ink-200 mx-1" aria-hidden="true" />
      <ToolButton label={t("bold")} active={s.bold} onClick={() => chain().toggleBold().run()}><Bold size={17} /></ToolButton>
      <ToolButton label={t("italic")} active={s.italic} onClick={() => chain().toggleItalic().run()}><Italic size={17} /></ToolButton>
      <ToolButton label={t("underline")} active={s.underline} onClick={() => chain().toggleUnderline().run()}><Underline size={17} /></ToolButton>
      <ToolButton label={t("strike")} active={s.strike} onClick={() => chain().toggleStrike().run()}><Strikethrough size={17} /></ToolButton>
      <span className="w-px h-6 bg-ink-200 mx-1" aria-hidden="true" />
      <ToolButton label={t("bullet")} active={s.bullet} onClick={() => chain().toggleBulletList().run()}><List size={18} /></ToolButton>
      <ToolButton label={t("ordered")} active={s.ordered} onClick={() => chain().toggleOrderedList().run()}><ListOrdered size={18} /></ToolButton>
      <ToolButton label={t("quote")} active={s.quote} onClick={() => chain().toggleBlockquote().run()}><Quote size={17} /></ToolButton>
      <ToolButton label={t("divider")} onClick={() => chain().setHorizontalRule().run()}><Minus size={18} /></ToolButton>
      <span className="w-px h-6 bg-ink-200 mx-1" aria-hidden="true" />
      <ToolButton label={t("link")} active={s.link} onClick={setLink}><Link2 size={17} /></ToolButton>
      <input ref={input} type="file" accept="image/*,.heic,.heif" className="sr-only" tabIndex={-1} aria-label={t("insertImage")} onChange={addImage} />
      <ToolButton label={t("insertImage")} disabled={uploading} onClick={() => input.current?.click()}>
        {uploading ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} />}
      </ToolButton>
      <span className="flex-1" />
      <ToolButton label={t("undo")} disabled={!s.undo} onClick={() => chain().undo().run()}><Undo2 size={17} /></ToolButton>
      <ToolButton label={t("redo")} disabled={!s.redo} onClick={() => chain().redo().run()}><Redo2 size={17} /></ToolButton>
    </div>
  );
}

/**
 * The news post editor. Produces only what the server keeps: headings, emphasis, lists,
 * quotes, dividers, links and the school's uploaded images.
 */
export default function RichTextEditor({ initialHtml, onChange, onError, label }: {
  initialHtml: string;
  onChange: (html: string) => void;
  onError: (message: string) => void;
  label: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ inline: false }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class: "post-content min-h-72 px-4 py-3 focus:outline-none",
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });

  return (
    <div className="border border-ink-200 rounded-xl bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
      {editor ? <Toolbar editor={editor} onError={onError} /> : <div className="h-12 border-b border-ink-200 bg-ink-50 rounded-t-xl" />}
      <EditorContent editor={editor} />
    </div>
  );
}
