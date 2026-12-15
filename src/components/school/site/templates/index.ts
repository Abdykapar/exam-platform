import { getPublicSchool } from "@/lib/server-api";
import type { SchoolTemplate } from "@/lib/api";
import { templateOf } from "../theme";
import type { TemplateSlots } from "./types";
import ClassicHeader from "./classic/Header";
import ClassicHomeHero from "./classic/HomeHero";
import ClassicPageHeader from "./classic/PageHeader";
import ClassicFooter from "./classic/Footer";
import { fontClass as classicFonts } from "./classic/fonts";
import SmartHeader from "./smart/Header";
import SmartHomeHero from "./smart/HomeHero";
import SmartPageHeader from "./smart/PageHeader";
import SmartFooter from "./smart/Footer";
import { fontClass as smartFonts } from "./smart/fonts";
import PrestigeHeader from "./prestige/Header";
import PrestigeHomeHero from "./prestige/HomeHero";
import PrestigePageHeader from "./prestige/PageHeader";
import PrestigeFooter from "./prestige/Footer";
import { fontClass as prestigeFonts } from "./prestige/fonts";
import PlayfulHeader from "./playful/Header";
import PlayfulHomeHero from "./playful/HomeHero";
import PlayfulPageHeader from "./playful/PageHeader";
import PlayfulFooter from "./playful/Footer";
import { fontClass as playfulFonts } from "./playful/fonts";

export type { HeroStats, NavItem, SiteInfo } from "./types";

/** The parts that differ per template. Everything between header and footer is shared. */
export const TEMPLATES: Record<SchoolTemplate, TemplateSlots> = {
  classic: { Header: ClassicHeader, HomeHero: ClassicHomeHero, PageHeader: ClassicPageHeader, Footer: ClassicFooter, fontClass: classicFonts },
  smart: { Header: SmartHeader, HomeHero: SmartHomeHero, PageHeader: SmartPageHeader, Footer: SmartFooter, fontClass: smartFonts },
  prestige: { Header: PrestigeHeader, HomeHero: PrestigeHomeHero, PageHeader: PrestigePageHeader, Footer: PrestigeFooter, fontClass: prestigeFonts },
  playful: { Header: PlayfulHeader, HomeHero: PlayfulHomeHero, PageHeader: PlayfulPageHeader, Footer: PlayfulFooter, fontClass: playfulFonts },
};

/** The template a school's page renders with. getPublicSchool is cached per request, so this costs no extra fetch. */
export async function siteTemplate(subdomain: string) {
  const r = await getPublicSchool(subdomain);
  const id = r.ok ? templateOf(r.data.school) : "classic";
  return { id, ...TEMPLATES[id] };
}
