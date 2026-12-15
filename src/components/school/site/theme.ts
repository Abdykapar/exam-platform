import type { CSSProperties } from "react";
import { SCHOOL_TEMPLATES, type SchoolTemplate } from "@/lib/api";

/** Each template's text colour; the school colour is darkened toward it for buttons and links. */
export const INK: Record<SchoolTemplate, string> = {
  classic: "#0B1F1A",
  smart: "#0A0F1F",
  prestige: "#0E1A33",
  playful: "#1F2A44",
};

/** The school's template, or "classic" for schools saved before templates existed. */
export const templateOf = (school: { template?: string | null }): SchoolTemplate =>
  SCHOOL_TEMPLATES.includes(school.template as SchoolTemplate) ? (school.template as SchoolTemplate) : "classic";

type Rgb = number[];
const rgb = (h: string): Rgb => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lum = (c: Rgb) => {
  const f = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const con = (a: Rgb, b: Rgb) => {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t);
const hex6 = (c: Rgb) => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");

/**
 * The four colour variables every template reads, from the school's colour (see the design handoff):
 * --accent the colour itself (decoration), --strong darkened until white text on it reaches 4.6:1
 * (buttons, links), --tint mixed 88% with white (backgrounds), --on ink or white, whichever reads better on --accent.
 */
export function schoolTheme(hex: string, ink: string) {
  const base = /^#[0-9a-fA-F]{6}$/.test(hex) ? rgb(hex) : rgb("#2563eb");
  const inkC = rgb(ink), white = [255, 255, 255];
  let strong = base, t = 0;
  while (con(strong, white) < 4.6 && t < 1) {
    t += 0.04;
    strong = mix(base, inkC, t);
  }
  return {
    "--accent": hex6(base),
    "--strong": hex6(strong),
    "--tint": hex6(mix(base, white, 0.88)),
    "--on": con(base, inkC) >= con(base, white) ? ink : "#ffffff",
  } as CSSProperties;
}
