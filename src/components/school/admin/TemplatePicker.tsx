"use client";
import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";
import { SCHOOL_TEMPLATES, type SchoolTemplate } from "@/lib/api";
import { INK, schoolTheme } from "@/components/school/site/theme";

const INFO: Record<SchoolTemplate, { name: string; look: string }> = {
  classic: { name: "Classic", look: "White, soft tint hero, dark footer" },
  smart: { name: "Smart", look: "Grey, dark tile hero, lime highlights" },
  prestige: { name: "Prestige", look: "Navy and cream, serif, gold frame" },
  playful: { name: "Playful", look: "Pastel shapes, round buttons, yellow footer" },
};

/** A bar standing for a line of text. */
const Line = ({ w, c, h = 4 }: { w: number | string; c: string; h?: number }) => (
  <div style={{ width: w, height: h, borderRadius: 2, background: c }} />
);

/** Each template's header, hero and footer in miniature, in the school's colour. */
const PREVIEW: Record<SchoolTemplate, () => ReactNode> = {
  classic: () => (
    <div style={{ height: "100%", background: "#fff", display: "flex", flexDirection: "column" }}>
      <div style={{ height: 3, background: "var(--accent)" }} />
      <div style={{ height: 14, borderBottom: "1px solid #E4ECEA", display: "flex", alignItems: "center", gap: 4, padding: "0 8px" }}>
        <div style={{ width: 7, height: 7, borderRadius: 2, background: "var(--tint)" }} /><Line w={28} c="#0B1F1A" h={3} />
      </div>
      <div style={{ flex: 1, background: "linear-gradient(180deg,var(--tint),#fff)", display: "flex", gap: 8, padding: "10px 8px", alignItems: "center" }}>
        <div style={{ flex: 1, display: "grid", gap: 4 }}>
          <Line w="85%" c="#0B1F1A" h={6} /><Line w="60%" c="#3E5650" h={3} />
          <div style={{ display: "flex", gap: 3 }}><Line w={22} c="var(--strong)" h={8} /><Line w={22} c="#D5E3DF" h={8} /></div>
        </div>
        <div style={{ width: "40%", aspectRatio: "4/3", borderRadius: 6, background: "#E4ECEA" }} />
      </div>
      <div style={{ height: 14, background: "#0B1F1A" }} />
    </div>
  ),
  smart: () => (
    <div style={{ height: "100%", background: "#F5F6FA", display: "flex", flexDirection: "column" }}>
      <div style={{ height: 14, background: "#fff", borderBottom: "1px solid #E4E7F0", display: "flex", alignItems: "center", gap: 4, padding: "0 8px" }}>
        <div style={{ width: 7, height: 7, borderRadius: 2, background: "var(--accent)" }} /><Line w={28} c="#0A0F1F" h={3} />
      </div>
      <div style={{ flex: 1, padding: 6, display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 4 }}>
        <div style={{ gridRow: "1 / span 2", borderRadius: 6, background: "#0A0F1F", padding: 6, display: "grid", alignContent: "end", gap: 3 }}>
          <Line w="80%" c="#fff" h={5} /><Line w={20} c="#C8F169" h={6} />
        </div>
        <div style={{ borderRadius: 6, background: "var(--accent)" }} />
        <div style={{ borderRadius: 6, background: "#fff", border: "1px solid #E4E7F0" }} />
        <div style={{ borderRadius: 6, background: "#DCE1F2" }} />
        <div style={{ borderRadius: 6, background: "#C8F169" }} />
      </div>
      <div style={{ height: 12, background: "#fff", borderTop: "1px solid #E4E7F0" }} />
    </div>
  ),
  prestige: () => (
    <div style={{ height: "100%", background: "#F7F3EA", display: "flex", flexDirection: "column" }}>
      <div style={{ background: "#0E1A33", padding: "0 8px 14px" }}>
        <div style={{ height: 14, borderBottom: "1px solid rgba(201,165,76,.3)", display: "flex", alignItems: "center", gap: 4 }}>
          <div style={{ width: 7, height: 7, border: "1px solid var(--accent)" }} /><Line w={28} c="#F7F3EA" h={3} />
        </div>
        <div style={{ display: "flex", gap: 8, paddingTop: 8, alignItems: "center" }}>
          <div style={{ flex: 1, display: "grid", gap: 4 }}>
            <Line w={20} c="var(--accent)" h={2} /><Line w="85%" c="#F7F3EA" h={6} /><Line w={22} c="var(--accent)" h={8} />
          </div>
          <div style={{ width: "40%", aspectRatio: "4/3", background: "#1C2A4A", outline: "1px solid var(--accent)", outlineOffset: 2 }} />
        </div>
      </div>
      <div style={{ margin: "-8px 10px 0", height: 14, background: "#fff", boxShadow: "0 4px 8px -4px rgba(14,26,51,.4)" }} />
      <div style={{ flex: 1 }} />
      <div style={{ height: 12, background: "#0E1A33" }} />
    </div>
  ),
  playful: () => (
    <div style={{ height: "100%", background: "#fff", display: "flex", flexDirection: "column" }}>
      <div style={{ height: 16, display: "flex", alignItems: "center", gap: 4, padding: "0 8px" }}>
        <div style={{ width: 8, height: 8, borderRadius: 3, background: "#FFD43B", transform: "rotate(-6deg)" }} /><Line w={28} c="#1F2A44" h={3} />
      </div>
      <div style={{ flex: 1, margin: "0 5px", borderRadius: 12, background: "var(--tint)", position: "relative", overflow: "hidden", display: "flex", gap: 6, padding: "8px", alignItems: "center" }}>
        <div style={{ position: "absolute", right: 10, top: 4, width: 16, height: 16, borderRadius: 99, background: "#FFD43B" }} />
        <div style={{ position: "absolute", left: -8, bottom: -8, width: 24, height: 24, borderRadius: 99, background: "#9BE3C7" }} />
        <div style={{ flex: 1, display: "grid", gap: 4, position: "relative" }}>
          <Line w="70%" c="#1F2A44" h={5} /><Line w="80%" c="var(--strong)" h={5} />
          <div style={{ display: "flex", gap: 3 }}><Line w={22} c="var(--strong)" h={8} /><Line w={22} c="#FFD43B" h={8} /></div>
        </div>
        <div style={{ width: 34, height: 34, borderRadius: "58% 42% 46% 54%/50% 56% 44% 50%", background: "#CFE6FF", border: "2px solid #fff", position: "relative" }} />
      </div>
      <div style={{ height: 12, marginTop: 5, background: "#FFD43B" }} />
    </div>
  ),
};

/** Choose the school site's design; each option previews it in the school's colour. */
export default function TemplatePicker({ value, color, onChange }: {
  value: SchoolTemplate;
  color: string;
  onChange: (t: SchoolTemplate) => void;
}) {
  return (
    <fieldset className="border border-ink-200 rounded-xl p-4">
      <legend className="px-1 text-sm font-semibold text-ink-900">Site design</legend>
      <p className="text-xs text-ink-600 mb-3">Every design shows the same pages. Your colour is used for buttons and highlights.</p>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {SCHOOL_TEMPLATES.map(id => {
          const on = id === value;
          return (
            <label key={id}
              className={`relative flex flex-col gap-2 rounded-xl border-2 p-2 cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600 ${on ? "border-brand-600 bg-brand-50" : "border-ink-200 hover:border-ink-300"}`}>
              <input type="radio" name="template" value={id} checked={on} onChange={() => onChange(id)} className="sr-only-b" />
              <div aria-hidden="true" className="aspect-[16/10] rounded-lg overflow-hidden border border-ink-200"
                style={schoolTheme(color, INK[id]) as CSSProperties}>
                {PREVIEW[id]()}
              </div>
              <span className="px-1">
                <span className="flex items-center gap-1 text-sm font-bold text-ink-900">
                  {INFO[id].name}{on && <Check size={14} className="text-brand-600" aria-hidden="true" />}
                </span>
                <span className="block text-xs text-ink-600">{INFO[id].look}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
