"use client";
import { useRef, useState } from "react";
import { AlertTriangle, FileSpreadsheet, Loader2, Plus, Printer, Shuffle, Trash2, Upload } from "lucide-react";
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
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-bold text-slate-800">1. Students</h2>
          <p className="text-sm text-slate-500 mt-1">
            An Excel file (.xlsx) with columns <b>Last name</b>, <b>First name</b>, <b>Class</b> (or Фамилия, Имя, Класс).
            A single <b>ФИО</b> column works too, and so does one sheet per class named like &quot;7А&quot;.
          </p>
        </div>
        <button type="button" onClick={() => input.current?.click()} disabled={loading} className={`${btnSecondary} shrink-0`}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {file ? "Change file" : "Upload file"}
        </button>
        <input ref={input} type="file" hidden accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
      </div>

      {file && info && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <FileSpreadsheet size={16} className="text-emerald-600" />
            <span className="font-medium">{file.name}</span> · <b>{info.total}</b> students in <b>{info.classes.length}</b> classes
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.classes.map(c => (
              <span key={c.name} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                {c.name} · {c.count}
              </span>
            ))}
          </div>
          {info.issues.length > 0 && (
            <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle size={15} /> {info.issues.length} row{info.issues.length > 1 ? "s" : ""} skipped
              </div>
              <ul className="list-disc pl-5 max-h-32 overflow-auto">
                {info.issues.map((i, k) => (
                  <li key={k}>{i.sheet}{i.row ? `, row ${i.row}` : ""}: {i.message}</li>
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
  const update = (i: number, patch: Partial<RoomRow>) => setRooms(rooms.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
      <div>
        <h2 className="font-bold text-slate-800">2. Rooms</h2>
        <p className="text-sm text-slate-500 mt-1">Each room gets a mix of all classes, in proportion to its size. Rooms are remembered in this browser.</p>
      </div>
      <div className="space-y-2">
        {rooms.map((r, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input className={inputCls} placeholder="Room, e.g. 7a" value={r.name} maxLength={40}
              onChange={e => update(i, { name: e.target.value })} />
            <input className={`${inputCls} w-32!`} type="number" min={1} max={1000} placeholder="Seats" value={r.capacity}
              onChange={e => update(i, { capacity: e.target.value })} />
            <button type="button" title="Remove room" disabled={rooms.length === 1}
              onClick={() => setRooms(rooms.filter((_, k) => k !== i))}
              className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 rounded-xl transition-colors">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <button type="button" className={btnSecondary}
          onClick={() => setRooms([...rooms, { name: "", capacity: rooms.at(-1)?.capacity ?? "30" }])}>
          <Plus size={16} /> Add room
        </button>
        <span className={`text-sm font-medium ${students !== null && seats < students ? "text-red-600" : "text-slate-500"}`}>
          {seats} seats{students !== null && ` for ${students} students`}
        </span>
      </div>
    </section>
  );
}

function RoomSheet({ room, title, first }: { room: RoomList; title: string; first: boolean }) {
  return (
    <section className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-6 print:shadow-none print:border-0 print:rounded-none print:p-0 ${first ? "" : "print:break-before-page"}`}>
      {title && <div className="text-sm text-slate-500 mb-1">{title}</div>}
      <div className="flex items-baseline justify-between mb-4">
        <h3 className="text-xl font-extrabold text-slate-900">Room {room.name}</h3>
        <span className="text-sm text-slate-500">{room.students.length} students</span>
      </div>
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left text-slate-600 border-b-2 border-slate-300">
            <th className="py-1.5 pr-3 w-12">№</th>
            <th className="py-1.5 pr-3">Last name</th>
            <th className="py-1.5 pr-3">First name</th>
            <th className="py-1.5 w-20">Class</th>
          </tr>
        </thead>
        <tbody>
          {room.students.map((s, i) => (
            <tr key={i} className="border-b border-slate-200 break-inside-avoid">
              <td className="py-1.5 pr-3 text-slate-400">{i + 1}</td>
              <td className="py-1.5 pr-3 font-medium text-slate-900">{s.lastName}</td>
              <td className="py-1.5 pr-3 text-slate-700">{s.firstName}</td>
              <td className="py-1.5 font-semibold text-slate-700">{s.className}</td>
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
      setError(errMsg(err, "Could not read the file"));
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
      setError(errMsg(err, "Could not split students into rooms"));
    } finally {
      setPlanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Exam rooms</h1>
          <p className="text-slate-500 text-sm mt-1">
            Split the whole school into exam rooms and print a student list for each room.
            Classes and grades are mixed, so students next to each other on a list are, where possible, from different grades.
          </p>
        </div>
        <ErrorBanner message={error} />
        <StudentsStep file={file} info={info} loading={reading} onFile={handleFile} />
        <RoomsStep rooms={rooms} setRooms={changeRooms} students={info?.total ?? null} />

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-slate-800">3. Lists</h2>
          <Field label="Heading on each page (optional)" hint="e.g. the exam name and date">
            <input className={inputCls} value={title} maxLength={120} onChange={e => setTitle(e.target.value)}
              placeholder="Final exam · 15 December 2026" />
          </Field>
          <div className="flex gap-2 flex-wrap">
            <button type="button" className={btnPrimary} onClick={makeLists}
              disabled={!file || !validRooms.length || planning || reading}>
              {planning ? <Loader2 size={16} className="animate-spin" /> : lists ? <Shuffle size={16} /> : <FileSpreadsheet size={16} />}
              {lists ? "Reshuffle" : "Make lists"}
            </button>
            {lists && (
              <button type="button" className={btnSecondary} onClick={() => window.print()}>
                <Printer size={16} /> Print ({lists.length} pages)
              </button>
            )}
          </div>
          {lists && (
            <div className="flex flex-wrap gap-1.5">
              {lists.map(r => (
                <span key={r.name} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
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
