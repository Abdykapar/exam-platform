/* eslint-disable @next/next/no-img-element -- uploads are already resized WebP that Caddy serves; next/image can't fetch them */
import clsx from "clsx";
import type { ImageRef } from "@/lib/api";

/**
 * A school's logo, or its emoji while it has none. Size, corners and border come from
 * className, e.g. "w-12 h-12 rounded-xl border border-ink-200 text-2xl".
 */
export default function SchoolLogo({ school, className, large = false }: {
  school: { emoji: string; logo?: ImageRef | null };
  className?: string;
  /** Use the full-size copy (512px) instead of the 480px one, e.g. for big headers. */
  large?: boolean;
}) {
  const base = clsx("shrink-0 inline-flex items-center justify-center overflow-hidden bg-white", className);
  if (!school.logo) return <span aria-hidden="true" className={base}>{school.emoji}</span>;
  return <img src={large ? school.logo.url : school.logo.smallUrl} alt="" className={clsx(base, "object-contain")} />;
}
