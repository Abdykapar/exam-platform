import { NextResponse, type NextRequest } from "next/server";
import { mainHost, subdomainOfHost } from "@/lib/site";

/** Pages a school's site has; every other path on a school host belongs to the main site. */
const SCHOOL_PATH = /^\/(?:(?:exams|contact|news|events|gallery|staff)\/?|news\/[a-z0-9-]{1,80}\/?|gallery\/[0-9a-f]{24}\/?)?$/;
const SUBDOMAIN = /^[a-z0-9-]{1,63}$/;

/**
 * School sites: lyceum12.bilim.biz/contact is served by /s/lyceum12/contact, while the address
 * bar keeps the school's URL. Sign-in, exams and dashboards stay on the main site, so a school
 * host redirects those there (the login token lives in the main site's storage).
 */
export function proxy(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  const { pathname, search } = req.nextUrl;
  const sub = subdomainOfHost(host);

  if (sub) {
    if (!SCHOOL_PATH.test(pathname)) {
      return NextResponse.redirect(`${proto}://${mainHost(host)}${pathname}${search}`);
    }
    const url = req.nextUrl.clone();
    url.pathname = `/s/${sub}${pathname.replace(/\/$/, "")}`;
    const headers = new Headers(req.headers);
    headers.set("x-main-origin", `${proto}://${mainHost(host)}`);
    return NextResponse.rewrite(url, { request: { headers } });
  }

  // School pages are only served on their own subdomain
  const m = /^\/s\/([^/]+)(\/.*)?$/.exec(pathname);
  if (m) {
    if (!SUBDOMAIN.test(m[1])) return NextResponse.redirect(`${proto}://${host}/`);
    return NextResponse.redirect(`${proto}://${m[1]}.${mainHost(host)}${m[2] ?? "/"}${search}`);
  }
  return NextResponse.next();
}

export const config = {
  // Not the API (Caddy or the rewrite in next.config.ts sends it to the backend) nor static files
  matcher: ["/((?!api/|_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
