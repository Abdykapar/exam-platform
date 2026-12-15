import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getSiteEvents, pageParam } from "@/lib/server-api";
import { siteTemplate } from "@/components/school/site/templates";
import SectionHead from "@/components/school/site/SectionHead";
import EventItem from "@/components/school/site/EventItem";
import Pager from "@/components/school/site/Pager";

type Props = { params: Promise<{ subdomain: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("events") };
}

export default async function SchoolEvents({ params, searchParams }: Props) {
  const { subdomain } = await params;
  const [r, T] = await Promise.all([getSiteEvents(subdomain, pageParam((await searchParams).page)), siteTemplate(subdomain)]);
  if (!r.ok) return null;
  const [t, locale] = await Promise.all([getTranslations("school"), getLocale()]);
  const { upcoming, past, page, pages } = r.data;
  // Upcoming events on the first page; later pages only go further back in the past
  const showUpcoming = page === 1 && upcoming.length > 0;
  return (
    <>
      <T.PageHeader title={t("events")} lead={t("eventsLead")} />
      {showUpcoming && (
        <section className="t-sec t-wrap t-first">
          <div className="t-events">{upcoming.map(e => <EventItem key={e._id} event={e} locale={locale} />)}</div>
        </section>
      )}
      {past.length > 0 && (
        <section className={showUpcoming ? "t-sec t-wrap" : "t-sec t-wrap t-first"}>
          <SectionHead title={t("pastEvents")} />
          <div className="t-events">{past.map(e => <EventItem key={e._id} event={e} locale={locale} past />)}</div>
          <Pager page={page} pages={pages} path="/events" />
        </section>
      )}
    </>
  );
}
