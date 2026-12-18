"use client";
import { useEffect, useState } from "react";
import type { ApiError } from "@/lib/api";

/** Large, spaced-out field for a 6-digit email code. */
export const codeInput =
  "input min-h-14 rounded-xl text-center text-[26px] font-extrabold tracking-[0.4em] placeholder:text-ink-200 placeholder:tracking-[0.4em]";

export const onlyDigits = (v: string) => v.replace(/\D/g, "").slice(0, 6);

/** Only same-site relative paths, so ?next= can't send people to another site. */
export const safeNext = (next?: string) => (next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");

/** Seconds from the API's "Please wait N seconds" (429, in any language), else 0. */
export const waitSeconds = (err: ApiError) =>
  err.status === 429 ? Number(/\d+/.exec(err.message)?.[0] ?? 60) : 0;

/** A seconds counter that ticks down to 0. */
export function useCountdown(): [number, (s: number) => void] {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(s => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return [left, setLeft];
}
