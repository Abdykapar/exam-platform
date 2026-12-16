"use client";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Loader2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { contentApi, type EventInput, type SchoolEvent } from "@/lib/school-content-api";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";
import ImagePicker from "./ImagePicker";
import { SCHOOL_TIME_ZONE } from "@/lib/format";

/**
 * Event times are entered and shown in the school's time zone, whatever the device's, so what
 * the owner types is what visitors see. (Kyrgyzstan has no daylight saving.)
 */
function zoneOffsetMs(at: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SCHOOL_TIME_ZONE, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const n = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - at.getTime();
}

/** ISO → the value of a date or datetime-local input, as a wall time in the school's zone. */
const toInput = (iso: string | null | undefined, dateOnly: boolean) => {
  if (!iso) return "";
  const d = new Date(iso);
  const wall = new Date(d.getTime() + zoneOffsetMs(d)).toISOString();
  return dateOnly ? wall.slice(0, 10) : wall.slice(0, 16);
};

/** An input's value (wall time in the school's zone) → ISO. All-day events span whole days. */
const fromInput = (value: string, dateOnly: boolean, endOfDay = false) => {
  const asUtc = new Date(`${dateOnly ? `${value}T${endOfDay ? "23:59:59" : "00:00:00"}` : `${value}:00`}Z`);
  return new Date(asUtc.getTime() - zoneOffsetMs(asUtc)).toISOString();
};

/** How the admin list shows when an event is. */
function when(ev: SchoolEvent) {
  const opts: Intl.DateTimeFormatOptions = ev.allDay
    ? { timeZone: SCHOOL_TIME_ZONE, day: "numeric", month: "short", year: "numeric" }
    : { timeZone: SCHOOL_TIME_ZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };
  const fmt = new Intl.DateTimeFormat(undefined, opts);
  return ev.endsAt ? fmt.formatRange(new Date(ev.startsAt), new Date(ev.endsAt)) : fmt.format(new Date(ev.startsAt));
}

type Form = {
  title: string;
  allDay: boolean;
  start: string;
  end: string;
  location: string;
  description: string;
  cover: SchoolEvent["cover"];
  coverChanged: boolean;
};

const toForm = (ev: SchoolEvent | null): Form => ({
  title: ev?.title ?? "",
  allDay: ev?.allDay ?? false,
  start: toInput(ev?.startsAt, ev?.allDay ?? false),
  end: toInput(ev?.endsAt, ev?.allDay ?? false),
  location: ev?.location ?? "",
  description: ev?.description ?? "",
  cover: ev?.cover ?? null,
  coverChanged: false,
});

function EventForm({ event, onSaved, onCancel }: { event: SchoolEvent | null; onSaved: () => void; onCancel: () => void }) {
  const [form, setForm] = useState<Form>(toForm(event));
  const t = useTranslations("schoolAdmin.events");
  const tc = useTranslations("schoolAdmin.common");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }));

  const switchAllDay = (allDay: boolean) =>
    setForm(f => ({
      ...f,
      allDay,
      // Keep the chosen days when switching between date and date-and-time inputs
      start: f.start ? (allDay ? f.start.slice(0, 10) : `${f.start.slice(0, 10)}T09:00`) : "",
      end: f.end ? (allDay ? f.end.slice(0, 10) : `${f.end.slice(0, 10)}T10:00`) : "",
    }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const body: EventInput = {
        title: form.title.trim(),
        allDay: form.allDay,
        startsAt: fromInput(form.start, form.allDay),
        endsAt: form.end ? fromInput(form.end, form.allDay, true) : null,
        location: form.location,
        description: form.description,
      };
      if (form.coverChanged || !event) body.cover = form.cover?.upload ?? null;
      if (event) await contentApi.events.update(event._id, body);
      else await contentApi.events.create(body);
      onSaved();
    } catch (err) {
      setError(errMsg(err, t("saveFailed")));
      setSaving(false);
    }
  };

  const type = form.allDay ? "date" : "datetime-local";
  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-5">
      <h3 className="text-lg font-extrabold">{event ? t("editTitle") : t("newTitle")}</h3>
      <ErrorBanner message={error} />
      <Field label={t("title")}>
        <input className={inputCls} value={form.title} onChange={e => set("title", e.target.value)} required maxLength={200} />
      </Field>
      <label className="flex items-center gap-2 text-sm font-semibold text-ink-900 cursor-pointer w-fit">
        <input type="checkbox" checked={form.allDay} onChange={e => switchAllDay(e.target.checked)} className="w-4 h-4 accent-brand-600" />
        {t("allDay")}
      </label>
      <p className="text-xs text-ink-600 -mt-2">{t("tzNote")}</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={t("starts")}>
          <input type={type} className={inputCls} value={form.start} onChange={e => set("start", e.target.value)} required />
        </Field>
        <Field label={t("ends")}>
          <input type={type} className={inputCls} value={form.end} min={form.start || undefined} onChange={e => set("end", e.target.value)} />
        </Field>
      </div>
      <Field label={t("place")}>
        <input className={inputCls} value={form.location} onChange={e => set("location", e.target.value)} maxLength={200} placeholder={t("placePlaceholder")} />
      </Field>
      <Field label={t("description")}>
        <textarea className={`${inputCls} min-h-28`} value={form.description} onChange={e => set("description", e.target.value)} maxLength={3000} />
      </Field>
      <ImagePicker label={t("picture")} value={form.cover} purpose="event" aspect={16 / 9} maxWidth={1920}
        onChange={img => setForm(f => ({ ...f, cover: img, coverChanged: true }))} onError={setError} />
      <div className="flex gap-2">
        <button type="submit" className={btnPrimary} disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />} {t("save")}</button>
        <button type="button" className={btnSecondary} onClick={onCancel}>{tc("cancel")}</button>
      </div>
    </form>
  );
}

/** Events on the school's site. Owner only. */
export default function EventsTab() {
  const [data, setData] = useState<{ upcoming: SchoolEvent[]; past: SchoolEvent[] } | null>(null);
  const [editing, setEditing] = useState<SchoolEvent | "new" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const t = useTranslations("schoolAdmin.events");
  const tc = useTranslations("schoolAdmin.common");

  const load = useCallback(() => {
    contentApi.events.list().then(res => setData(res.data)).catch(err => setError(errMsg(err, t("loadFailed"))));
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const remove = async (ev: SchoolEvent) => {
    if (!confirm(t("confirmDelete", { title: ev.title }))) return;
    setBusy(ev._id);
    setError("");
    try {
      await contentApi.events.remove(ev._id);
      load();
    } catch (err) {
      setError(errMsg(err, t("deleteFailed")));
    } finally {
      setBusy(null);
    }
  };

  const list = (events: SchoolEvent[], title: string, past = false) => events.length > 0 && (
    <section className="space-y-2">
      <h3 className="text-sm font-bold text-ink-600 uppercase tracking-wide">{title}</h3>
      <ul className="bg-white rounded-2xl border border-ink-200 divide-y divide-ink-100">
        {events.map(ev => (
          <li key={ev._id} className={`flex flex-wrap items-center gap-3 p-4 ${past ? "opacity-70" : ""}`}>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink-900">{ev.title}</p>
              <p className="text-xs text-ink-600 flex flex-wrap gap-x-3">
                <span>{when(ev)}</span>
                {ev.location && <span className="inline-flex items-center gap-1"><MapPin size={12} />{ev.location}</span>}
              </p>
            </div>
            <button type="button" className={btnSecondary} onClick={() => setEditing(ev)}><Pencil size={15} /> {tc("edit")}</button>
            <button type="button" className={btnSecondary} disabled={busy === ev._id} onClick={() => remove(ev)} aria-label={t("deleteLabel", { title: ev.title })}>
              {busy === ev._id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  if (editing) {
    return <EventForm event={editing === "new" ? null : editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-600 max-w-xl">{t("lead")}</p>
        <button type="button" className={btnPrimary} onClick={() => setEditing("new")}><Plus size={16} /> {t("new")}</button>
      </div>
      <ErrorBanner message={error} />
      {!data ? (
        !error && <div className="h-40 bg-white rounded-2xl border border-ink-200 animate-pulse" />
      ) : data.upcoming.length + data.past.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-200 p-10 text-center space-y-2">
          <CalendarDays className="mx-auto text-ink-400" size={32} />
          <p className="text-sm text-ink-600">{t("empty")}</p>
        </div>
      ) : (
        <>
          {list(data.upcoming, t("upcoming"))}
          {list(data.past, t("past"), true)}
        </>
      )}
    </div>
  );
}
