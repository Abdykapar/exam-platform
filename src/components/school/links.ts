import type { SchoolSocials } from "@/lib/api";

const HANDLE_URL: Record<Exclude<keyof SchoolSocials, "website">, string> = {
  instagram: "https://instagram.com/",
  telegram: "https://t.me/",
  facebook: "https://facebook.com/",
};

/** Turns what the school typed (a link, a domain or an @handle) into a safe https link, or null. */
export function socialUrl(kind: keyof SchoolSocials, value?: string): string | null {
  const v = value?.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : null;
  // Without a protocol it must look like a domain, e.g. lyceum12.kg or facebook.com/lyceum12
  if (kind === "website" || v.includes(".")) {
    return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(v) ? `https://${v}` : null;
  }
  const handle = v.replace(/^@/, "");
  return /^[A-Za-z0-9_.]{1,64}$/.test(handle) ? `${HANDLE_URL[kind]}${handle}` : null;
}

/** Visible text for a social link: the handle or the host. */
export const socialLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
