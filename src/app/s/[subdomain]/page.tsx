import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, BookOpen, Users } from "lucide-react";
import { getPublicSchool, getSiteOverview, mainOrigin } from "@/lib/server-api";
import { ExamCard } from "@/components/site/ExamCard";
import ContactList from "@/components/school/ContactList";
import PostCard from "@/components/school/site/PostCard";
import EventItem from "@/components/school/site/EventItem";

const FEATURED = 6;

type Params = { params: Promise<{ subdomain: string }> };

/** Just the school's name, without the " — Bilim" the main site adds. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await getPublicSchool((await params).subdomain);
  return r.ok ? { title: { absolute: r.data.school.name } } : {};
}

export default async function SchoolHome({ params }: Params) {
  const { subdomain } = await params;
  const [r, overview] = await Promise.all([getPublicSchool(subdomain), getSiteOverview(subdomain)]);
  if (!r.ok) return null; // the layout shows the error or 404
  const { school, teacherCount, exams } = r.data;
  const { latestPosts = [], upcomingEvents = [] } = overview.ok ? overview.data : {};
  const [t, locale, main] = await Promise.all([getTranslations("school"), getLocale(), mainOrigin()]);
  const more = (href: string, label: string) => (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-bold" style={{ color: "var(--school)" }}>
      {label} <ArrowRight size={15} aria-hidden="true" />
    </Link>
  );

  return (
    <>
      <section className="card rounded-[20px] overflow-hidden">
        {school.cover && (
          // eslint-disable-next-line @next/next/no-img-element -- uploads are resized WebP served by Caddy
          <img src={school.cover.url} alt="" width={school.cover.width} height={school.cover.height}
            className="w-full aspect-[3/1] object-cover bg-ink-100" />
        )}
        <div className="p-6 sm:p-8 flex flex-col gap-4">
          <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-tight">{school.name}</h1>
          {school.description
            ? <p className="text-[15px] leading-relaxed text-ink-900 whitespace-pre-line max-w-3xl">{school.description}</p>
            : <p className="text-[15px] text-ink-600">{t("noDescription")}</p>}
          <div className="flex flex-wrap gap-3 text-sm font-bold text-ink-600">
            <span className="inline-flex items-center gap-1.5"><Users size={16} aria-hidden="true" />{t("teachers", { count: teacherCount })}</span>
            <span className="inline-flex items-center gap-1.5"><BookOpen size={16} aria-hidden="true" />{t("examCount", { count: exams.length })}</span>
          </div>
        </div>
      </section>

      {latestPosts.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-xl font-extrabold">{t("latestNews")}</h2>
            {more("/news", t("allNews"))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latestPosts.map(p => <PostCard key={p._id} post={p} locale={locale} />)}
          </div>
        </section>
      )}

      {upcomingEvents.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-xl font-extrabold">{t("upcomingEvents")}</h2>
            {more("/events", t("allEvents"))}
          </div>
          <div className="flex flex-col gap-3">
            {upcomingEvents.map(e => <EventItem key={e._id} event={e} locale={locale} compact />)}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-extrabold">{t("featured")}</h2>
          {exams.length > FEATURED && more("/exams", t("allExams"))}
        </div>
        {exams.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exams.slice(0, FEATURED).map(e => <ExamCard key={e._id} exam={e} href={`${main}/exams/${e._id}`} />)}
          </div>
        ) : (
          <p className="card p-6 text-sm text-ink-600">{t("noExams")}</p>
        )}
      </section>

      <section className="card rounded-[20px] p-6 flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">{t("contactTitle")}</h2>
        <ContactList school={school} />
      </section>
    </>
  );
}
