import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getSiteEvents, pageParam } from "@/lib/server-api";
import EventItem from "@/components/school/site/EventItem";
import Pager from "@/components/school/site/Pager";

type Props = { params: Promise<{ subdomain: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("events") };
}

export default async function SchoolEvents({ params, searchParams }: Props) {
  const r = await getSiteEvents((await params).subdomain, pageParam((await searchParams).page));
  if (!r.ok) return null;
  const [t, locale] = await Promise.all([getTranslations("school"), getLocale()]);
  const { upcoming, past, page, pages } = r.data;
  return (
    <>
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight">{t("events")}</h1>
          <p className="text-sm text-ink-600 mt-1">{t("eventsLead")}</p>
        </div>
        {page === 1 && (upcoming.length
          ? <div className="flex flex-col gap-3">{upcoming.map(e => <EventItem key={e._id} event={e} locale={locale} />)}</div>
          : <p className="card p-6 text-sm text-ink-600">{t("noUpcoming")}</p>)}
      </section>
      {past.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-extrabold">{t("pastEvents")}</h2>
          <div className="flex flex-col gap-3">{past.map(e => <EventItem key={e._id} event={e} locale={locale} past />)}</div>
          <Pager page={page} pages={pages} path="/events" />
        </section>
      )}
    </>
  );
}
