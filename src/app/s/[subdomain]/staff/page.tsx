/* eslint-disable @next/next/no-img-element -- uploads are resized WebP that Caddy serves */
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSiteStaff } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("staff") };
}

const initials = (name: string) => name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();

/** Not in the design handoff: the same cards and grid as the other lists. */
export default async function SchoolStaff({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [r, T] = await Promise.all([getSiteStaff(subdomain), siteTemplate(subdomain)]);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  const { staff } = r.data;
  return (
    <>
      <T.PageHeader title={t("staff")} lead={t("staffLead")} />
      {staff.length > 0 && (
        <section className="t-sec t-wrap t-first">
          <div className="t-grid">
            {staff.map(s => (
              <div key={s._id} className="t-card t-staff">
                {s.photo
                  ? <img className="t-avatar" src={s.photo.smallUrl} alt="" loading="lazy" />
                  : <span className="t-avatar" aria-hidden="true">{initials(s.name)}</span>}
                <h3 className="t-title" style={{ marginTop: 16 }}>{s.name}</h3>
                {(s.position || s.subject) && <div className="t-meta">{[s.position, s.subject].filter(Boolean).join(" · ")}</div>}
                {s.bio && <p className="t-text">{s.bio}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
