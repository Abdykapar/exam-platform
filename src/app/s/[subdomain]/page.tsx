import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getPublicSchool, getSiteAlbums, getSiteEvents, getSiteOverview, mainOrigin } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";
import SectionHead from "@/components/school/site/SectionHead";
import PostCard from "@/components/school/site/PostCard";
import EventItem from "@/components/school/site/EventItem";
import ExamItem from "@/components/school/site/ExamItem";
import ContactCards, { hasContacts } from "@/components/school/site/ContactCards";

/** How many news posts, events and exams the home page shows. */
const HOME_ITEMS = 3;

type Params = { params: Promise<{ subdomain: string }> };

/** Just the school's name, without the " — Bilim" the main site adds. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await getPublicSchool((await params).subdomain);
  return r.ok ? { title: { absolute: r.data.school.name } } : {};
}

export default async function SchoolHome({ params }: Params) {
  const { subdomain } = await params;
  const [r, overview, albums, T] = await Promise.all([
    getPublicSchool(subdomain), getSiteOverview(subdomain), getSiteAlbums(subdomain), siteTemplate(subdomain),
  ]);
  if (!r.ok) return null; // the layout shows the error or 404
  const { school, teacherCount, exams } = r.data;
  const { latestPosts = [], upcomingEvents = [] } = overview.ok ? overview.data : {};
  const albumList = albums.ok ? albums.data.albums : [];
  // The overview stops at a few events; only prestige shows how many there are
  const events = T.id === "prestige" ? await getSiteEvents(subdomain, 1) : null;
  const [t, locale, main] = await Promise.all([getTranslations("school"), getLocale(), mainOrigin()]);

  return (
    <>
      <T.HomeHero
        school={school}
        locale={locale}
        stats={{
          teachers: teacherCount,
          exams: exams.length,
          events: events?.ok ? events.data.upcoming.length : upcomingEvents.length,
          albums: albumList.length,
        }}
        // The school's own cover, else the first photo of the latest album (albums come newest first)
        picture={school.cover ?? albumList[0]?.cover ?? null}
        nextEvent={upcomingEvents[0] ?? null}
      />

      {latestPosts.length > 0 && (
        <section className="t-sec t-wrap">
          <SectionHead title={t("latestNews")} href="/news" linkLabel={t("allNews")} />
          <div className="t-grid">
            {latestPosts.slice(0, HOME_ITEMS).map(p => <PostCard key={p._id} post={p} locale={locale} />)}
          </div>
        </section>
      )}

      {upcomingEvents.length > 0 && (
        <section className="t-sec t-wrap">
          <SectionHead title={t("upcomingEvents")} href="/events" linkLabel={t("allEvents")} />
          <div className="t-events">
            {upcomingEvents.slice(0, HOME_ITEMS).map(e => <EventItem key={e._id} event={e} locale={locale} />)}
          </div>
        </section>
      )}

      {exams.length > 0 && (
        <section className="t-sec t-wrap">
          <SectionHead title={t("featured")} href="/exams" linkLabel={t("allExams")} />
          <div className="t-grid">
            {exams.slice(0, HOME_ITEMS).map(e => <ExamItem key={e._id} exam={e} href={`${main}/exams/${e._id}`} locale={locale} />)}
          </div>
        </section>
      )}

      {hasContacts(school) && (
        <section className="t-sec t-wrap">
          <SectionHead title={t("contactTitle")} />
          <ContactCards school={school} />
        </section>
      )}
    </>
  );
}
