import { cache } from "react";
import { headers } from "next/headers";
import type { Exam, PublicSchool } from "@/lib/api";
import type { Album, AlbumSummary, PublicPost, PublicStaff, SchoolEvent, SiteOverview } from "@/lib/school-content-api";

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

/** GET on the API that returns `data`; status 0 when the API could not be reached. */
async function getData<T>(path: string): Promise<ServerResult<T>> {
  try {
    const res = await fetch(`${await apiBase()}${path}`, { cache: "no-store" });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: (await res.json()).data as T };
  } catch (err) {
    console.error(`[server-api] GET ${path} failed:`, err);
    return { ok: false, status: 0 };
  }
}

const site = (subdomain: string, path: string) => `/public/schools/${encodeURIComponent(subdomain)}${path}`;

/** Which sections a school's site has, its latest news and next events. Cached per request (menu + home). */
export const getSiteOverview = cache((subdomain: string) => getData<SiteOverview>(site(subdomain, "/overview")));

export const getSitePosts = (subdomain: string, page: number) =>
  getData<{ posts: PublicPost[]; total: number; page: number; pages: number }>(site(subdomain, `/posts?page=${page}`));

/** Cached per request, so generateMetadata and the page share one fetch. */
export const getSitePost = cache((subdomain: string, slug: string) =>
  getData<{ post: PublicPost }>(site(subdomain, `/posts/${encodeURIComponent(slug)}`)));

export const getSiteEvents = (subdomain: string, page: number) =>
  getData<{ upcoming: SchoolEvent[]; past: SchoolEvent[]; page: number; pages: number }>(site(subdomain, `/events?page=${page}`));

export const getSiteAlbums = (subdomain: string) => getData<{ albums: AlbumSummary[] }>(site(subdomain, "/albums"));

export const getSiteAlbum = cache((subdomain: string, id: string) =>
  getData<{ album: Album }>(site(subdomain, `/albums/${encodeURIComponent(id)}`)));

export const getSiteStaff = (subdomain: string) => getData<{ staff: PublicStaff[] }>(site(subdomain, "/staff"));

/** This site's own origin, e.g. https://lyceum12.bilim.biz, for absolute links in metadata. */
export async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

/** A ?page= value as a page number from 1. */
export const pageParam = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1;
};
