import type { SchoolEvent } from "@/lib/school-content-api";
import { eventBadge, formatEventWhen } from "@/lib/format";

/** One event: a date badge, then title, when, where and the description. */
export default function EventItem({ event, locale, past = false }: { event: SchoolEvent; locale: string; past?: boolean }) {
  const badge = eventBadge(event.startsAt, locale);
  return (
    <div className={past ? "t-event is-past" : "t-event"}>
      <div className="t-date" aria-hidden="true">
        <span className="t-day">{badge.day}</span>
        <span className="t-mon">{badge.month.toLocaleUpperCase(locale)}</span>
      </div>
      <div className="t-evbody">
        <h3 className="t-title">{event.title}</h3>
        <div className="t-meta"><time dateTime={event.startsAt}>{formatEventWhen(event, locale)}</time></div>
        {event.location && <div className="t-loc">{event.location}</div>}
        {event.description && <p className="t-text">{event.description}</p>}
      </div>
    </div>
  );
}
