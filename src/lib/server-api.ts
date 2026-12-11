import { cache } from "react";
import { headers } from "next/headers";
import type { Exam, PublicSchool } from "@/lib/api";

/**
 * Base URL for API calls made on the Next server. BACKEND_URL points straight at the API;
 * without it we go through this site's own /api route (the rewrite, or Caddy in production).
 */
async function apiBase() {
  if (process.env.BACKEND_URL) return `${process.env.BACKEND_URL.replace(/\/$/, "")}/api`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}/api`;
}

/** status 0 = the API could not be reached. */
export type ServerResult<T> = { ok: true; data: T } | { ok: false; status: number };

/** Public exam info. Cached per request, so generateMetadata and the page share one fetch. */
export const getPublicExam = cache(async (id: string): Promise<ServerResult<Exam>> => {
  try {
    const res = await fetch(`${await apiBase()}/exams/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (!res.ok) return { ok: false, status: res.status };
    const body = await res.json();
    return { ok: true, data: body.data.exam as Exam };
  } catch (err) {
    console.error(`[server-api] GET /exams/${id} failed:`, err);
    return { ok: false, status: 0 };
  }
});

/** The API answers 404 for unknown ids and 400 for malformed ones: both mean "no such exam". */
export const isNotFound = (r: ServerResult<unknown>) => !r.ok && (r.status === 404 || r.status === 400);

/** An active school's public page. Cached per request: the layout, pages and metadata share it. */
export const getPublicSchool = cache(async (subdomain: string): Promise<ServerResult<PublicSchool>> => {
  try {
    const res = await fetch(`${await apiBase()}/public/schools/${encodeURIComponent(subdomain)}`, { cache: "no-store" });
    if (!res.ok) return { ok: false, status: res.status };
    const body = await res.json();
    return { ok: true, data: body.data as PublicSchool };
  } catch (err) {
    console.error(`[server-api] GET /public/schools/${subdomain} failed:`, err);
    return { ok: false, status: 0 };
  }
});

/** The main site (https://bilim.biz) as seen from a school page; set by src/proxy.ts. */
export async function mainOrigin() {
  const h = await headers();
  return h.get("x-main-origin") ?? "";
}
