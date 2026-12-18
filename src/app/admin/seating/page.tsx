"use client";
import { useRef, useState } from "react";
import { AlertTriangle, FileSpreadsheet, Loader2, Plus, Printer, Shuffle, Trash2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { api, type RoomList, type SeatingRoom, type SeatingStudents } from "@/lib/api";
import { btnPrimary, btnSecondary, ErrorBanner, errMsg, Field, inputCls } from "@/components/admin/ui";

const ROOMS_KEY = "seating-rooms";

type RoomRow = { name: string; capacity: string };

function loadRooms(): RoomRow[] {
  try {
    const saved = JSON.parse(localStorage.getItem(ROOMS_KEY) ?? "[]") as SeatingRoom[];
    if (Array.isArray(saved) && saved.length) {
      return saved.map(r => ({ name: String(r.name ?? ""), capacity: String(r.capacity ?? "") }));
    }
  } catch { /* ignore a corrupt value */ }
  return [{ name: "", capacity: "30" }];
}

function StudentsStep({ file, info, loading, onFile }: {
  file: File | null; info: SeatingStudents | null; loading: boolean; onFile: (f: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const t = useTranslations("seating");
  return (
    <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-bold text-ink-900">{t("students")}</h2>
          <p className="text-sm text-ink-600 mt-1">
            {t.rich("studentsLead", { b: chunks => <b>{chunks}</b> })}
          </p>
        </div>
        <button type="button" onClick={() => input.current?.click()} disabled={loading} className={`${btnSecondary} shrink-0`}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {file ? t("changeFile") : t("uploadFile")}
        </button>
        <input ref={input} type="file" hidden accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
      </div>

      {file && info && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-ink-600">
            <FileSpreadsheet size={16} className="text-brand-600" />
            <span className="font-medium">{file.name}</span> · {t.rich("fileSummary", { students: info.total, classes: info.classes.length, b: chunks => <b>{chunks}</b> })}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.classes.map(c => (
              <span key={c.name} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 text-brand-700">
                {c.name} · {c.count}
              </span>
            ))}
          </div>
          {info.issues.length > 0 && (
            <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle size={15} /> {t("skipped", { count: info.issues.length })}
              </div>
              <ul className="list-disc pl-5 max-h-32 overflow-auto">
                {info.issues.map((i, k) => (
                  <li key={k}>{i.sheet}{i.row ? t("row", { n: i.row }) : ""}: {i.message}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function RoomsStep({ rooms, setRooms, students }: {
  rooms: RoomRow[]; setRooms: (r: RoomRow[]) => void; students: number | null;
}) {
  const seats = rooms.reduce((s, r) => s + (Number(r.capacity) || 0), 0);
  const t = useTranslations("seating");
  const update = (i: number, patch: Partial<RoomRow>) => setRooms(rooms.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
      <div>
        <h2 className="font-bold text-ink-900">{t("rooms")}</h2>
        <p className="text-sm text-ink-600 mt-1">{t("roomsLead")}</p>
      </div>
      <div className="space-y-2">
        {rooms.map((r, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input className={inputCls} placeholder={t("roomPlaceholder")} value={r.name} maxLength={40}
              onChange={e => update(i, { name: e.target.value })} />
            <input className={`${inputCls} w-32!`} type="number" min={1} max={1000} placeholder={t("seatsPlaceholder")} value={r.capacity}
              onChange={e => update(i, { capacity: e.target.value })} />
            <button type="button" title={t("removeRoom")} disabled={rooms.length === 1}
              onClick={() => setRooms(rooms.filter((_, k) => k !== i))}
              className="p-2.5 text-ink-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 rounded-xl transition-colors">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <button type="button" className={btnSecondary}
          onClick={() => setRooms([...rooms, { name: "", capacity: rooms.at(-1)?.capacity ?? "30" }])}>
          <Plus size={16} /> {t("addRoom")}
        </button>
        <span className={`text-sm font-medium ${students !== null && seats < students ? "text-red-600" : "text-ink-600"}`}>
          {t("seats", { count: seats })}{students !== null && t("forStudents", { count: students })}
        </span>
      </div>
    </section>
  );
}

function RoomSheet({ room, title, first }: { room: RoomList; title: string; first: boolean }) {
  const t = useTranslations("seating");
  return (
    <section className={`bg-white rounded-2xl border border-ink-200 p-6 print:shadow-none print:border-0 print:rounded-none print:p-0 ${first ? "" : "print:break-before-page"}`}>
      {title && <div className="text-sm text-ink-600 mb-1">{title}</div>}
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="text-xl font-extrabold text-ink-900">{t("room", { name: room.name })}</h3>
        <span className="text-sm text-ink-600">{t("roomStudents", { count: room.students.length })}</span>
      </div>
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left text-ink-600 border-b-2 border-ink-300">
            <th className="py-1.5 pr-3 w-12">№</th>
            <th className="py-1.5 pr-3">{t("lastName")}</th>
            <th className="py-1.5 pr-3">{t("firstName")}</th>
            <th className="py-1.5 w-20">{t("class")}</th>
          </tr>
        </thead>
        <tbody>
          {room.students.map((s, i) => (
            <tr key={i} className="border-b border-ink-200 break-inside-avoid">
              <td className="py-1.5 pr-3 text-ink-400">{i + 1}</td>
              <td className="py-1.5 pr-3 font-medium text-ink-900">{s.lastName}</td>
              <td className="py-1.5 pr-3 text-ink-900">{s.firstName}</td>
              <td className="py-1.5 font-semibold text-ink-900">{s.className}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function SeatingPage() {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<SeatingStudents | null>(null);
  // Admin pages render only on the client (the layout waits for auth), so localStorage is available
  const [rooms, setRooms] = useState<RoomRow[]>(loadRooms);
  const [title, setTitle] = useState("");
  const [lists, setLists] = useState<RoomList[] | null>(null);
  const [reading, setReading] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState("");
  const t = useTranslations("seating");

  const changeRooms = (next: RoomRow[]) => {
    setRooms(next);
    setLists(null);
    localStorage.setItem(ROOMS_KEY, JSON.stringify(next.map(r => ({ name: r.name, capacity: Number(r.capacity) || 0 }))));
  };

  const handleFile = async (f: File) => {
    setError("");
    setReading(true);
    setLists(null);
    try {
      const res = await api.seating.students(f);
      setFile(f);
      setInfo(res.data);
    } catch (err) {
      setError(errMsg(err, t("readFailed")));
    } finally {
      setReading(false);
    }
  };

  const validRooms = rooms
    .map(r => ({ name: r.name.trim(), capacity: Number(r.capacity) }))
    .filter(r => r.name && r.capacity > 0);

  const makeLists = async () => {
    if (!file) return;
    setError("");
    setPlanning(true);
    try {
      const res = await api.seating.plan(file, validRooms);
      setLists(res.data.rooms);
    } catch (err) {
      setError(errMsg(err, t("planFailed")));
    } finally {
      setPlanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-6">
        <div>
          <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">{t("title")}</h1>
          <p className="text-ink-600 text-sm mt-1">
            {t("lead")}
          </p>
        </div>
        <ErrorBanner message={error} />
        <StudentsStep file={file} info={info} loading={reading} onFile={handleFile} />
        <RoomsStep rooms={rooms} setRooms={changeRooms} students={info?.total ?? null} />

        <section className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4">
          <h2 className="font-bold text-ink-900">{t("lists")}</h2>
          <Field label={t("heading")} hint={t("headingHint")}>
            <input className={inputCls} value={title} maxLength={120} onChange={e => setTitle(e.target.value)}
              placeholder={t("headingPlaceholder")} />
          </Field>
          <div className="flex gap-2 flex-wrap">
            <button type="button" className={btnPrimary} onClick={makeLists}
              disabled={!file || !validRooms.length || planning || reading}>
              {planning ? <Loader2 size={16} className="animate-spin" /> : lists ? <Shuffle size={16} /> : <FileSpreadsheet size={16} />}
              {lists ? t("reshuffle") : t("make")}
            </button>
            {lists && (
              <button type="button" className={btnSecondary} onClick={() => window.print()}>
                <Printer size={16} /> {t("print", { count: lists.length })}
              </button>
            )}
          </div>
          {lists && (
            <div className="flex flex-wrap gap-1.5">
              {lists.map(r => (
                <span key={r.name} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-ink-100 text-ink-900">
                  {r.name}: {r.students.length}/{r.capacity}
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {lists?.map((room, i) => <RoomSheet key={room.name} room={room} title={title} first={i === 0} />)}
    </div>
  );
}
