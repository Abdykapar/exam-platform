import { MapPin } from "lucide-react";
import type { SchoolEvent } from "@/lib/school-content-api";
import { eventBadge, formatEventWhen } from "@/lib/format";

/** One event: a date badge, its title, when and where, and (unless compact) its description. */
export default function EventItem({ event, locale, compact = false, past = false }: {
  event: SchoolEvent;
  locale: string;
  compact?: boolean;
  past?: boolean;
}) {
  const badge = eventBadge(event.startsAt, locale);
  return (
    <article className={`card rounded-[20px] p-5 flex gap-4 ${past ? "opacity-75" : ""}`}>
      <div aria-hidden="true" className="w-16 shrink-0 rounded-xl text-center py-2 text-white self-start"
        style={{ background: past ? "var(--color-ink-400)" : "var(--school)" }}>
        <div className="text-2xl font-extrabold leading-none">{badge.day}</div>
        <div className="text-xs font-bold uppercase mt-1">{badge.month}</div>
      </div>
      <div className="min-w-0 flex-1 flex flex-col gap-1.5">
        <h3 className="text-lg font-extrabold leading-snug">{event.title}</h3>
        <p className="text-sm font-semibold text-ink-600">
          <time dateTime={event.startsAt}>{formatEventWhen(event, locale)}</time>
        </p>
        {event.location && (
          <p className="text-sm text-ink-600 inline-flex items-center gap-1.5"><MapPin size={14} aria-hidden="true" />{event.location}</p>
        )}
        {event.description && (
          <p className={`text-[15px] text-ink-900 whitespace-pre-line ${compact ? "line-clamp-2" : ""}`}>{event.description}</p>
        )}
      </div>
      {!compact && event.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- uploads are resized WebP that Caddy serves
        <img src={event.cover.smallUrl} alt="" loading="lazy" className="hidden sm:block w-40 aspect-[16/9] object-cover rounded-xl self-start" />
      )}
    </article>
  );
}
