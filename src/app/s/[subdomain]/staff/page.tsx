/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSiteStaff } from "@/lib/server-api";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("staff") };
}

const initials = (name: string) => name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();

export default async function SchoolStaff({ params }: { params: Promise<{ subdomain: string }> }) {
  const r = await getSiteStaff((await params).subdomain);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const { staff } = r.data;
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight">{t("staff")}</h1>
        <p className="text-sm text-ink-600 mt-1">{t("staffLead")}</p>
      </div>
      {staff.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {staff.map(s => (
            <li key={s._id} className="card rounded-[20px] p-5 flex flex-col items-center text-center gap-3">
              {s.photo
                ? <img src={s.photo.smallUrl} alt="" loading="lazy" className="w-28 h-28 rounded-full object-cover bg-ink-100" />
                : <span aria-hidden="true" className="w-28 h-28 rounded-full inline-flex items-center justify-center text-3xl font-extrabold text-white" style={{ background: "var(--school)" }}>{initials(s.name)}</span>}
              <div>
                <h2 className="text-lg font-extrabold">{s.name}</h2>
                {(s.position || s.subject) && (
                  <p className="text-sm font-semibold text-ink-600">{[s.position, s.subject].filter(Boolean).join(" · ")}</p>
                )}
              </div>
              {s.bio && <p className="text-sm text-ink-900 whitespace-pre-line">{s.bio}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="card p-6 text-sm text-ink-600">{t("noStaff")}</p>
      )}
    </section>
  );
}
