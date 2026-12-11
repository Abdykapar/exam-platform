/**
 * The main site's domain; schools live at <subdomain>.<APP_DOMAIN>.
 * Development uses <subdomain>.localhost, which browsers resolve without any setup.
 */
export const APP_DOMAIN = (process.env.NEXT_PUBLIC_APP_DOMAIN || "bilim.biz").toLowerCase();

const RESERVED = new Set(["www"]);

/** The school subdomain in a Host header value, or null for the main site and other hosts. */
export function subdomainOfHost(host: string | null | undefined): string | null {
  if (!host) return null;
  const h = host.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  for (const base of [APP_DOMAIN, "localhost"]) {
    if (h.endsWith(`.${base}`)) {
      const sub = h.slice(0, -(base.length + 1));
      return sub && !sub.includes(".") && !RESERVED.has(sub) ? sub : null;
    }
  }
  return null;
}

/** The main site's host for this host: lyceum12.bilim.biz:443 → bilim.biz:443, x.localhost:3000 → localhost:3000. */
export function mainHost(host: string) {
  const sub = subdomainOfHost(host);
  return sub ? host.slice(sub.length + 1) : host.replace(/^www\./, "");
}

/** A school's public site, seen from the current page (browser only). */
export function schoolUrl(subdomain: string) {
  if (typeof window === "undefined") return `https://${subdomain}.${APP_DOMAIN}`;
  const { protocol, host } = window.location;
  return `${protocol}//${subdomain}.${mainHost(host)}`;
}

/** "; domain=.bilim.biz" so a cookie (the language) applies to the main site and every school site. */
export function sharedCookieDomain() {
  if (typeof window === "undefined") return "";
  const h = window.location.hostname;
  return h === APP_DOMAIN || h.endsWith(`.${APP_DOMAIN}`) ? `; domain=.${APP_DOMAIN}` : "";
}
