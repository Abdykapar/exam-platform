import type { ComponentType } from "react";
import type { ImageRef, School } from "@/lib/api";
import type { SchoolEvent } from "@/lib/school-content-api";

export interface NavItem {
  href: string;
  label: string;
}

/** What the header and footer of every page need. */
export interface SiteInfo {
  school: School;
  /** Only sections that have content. */
  nav: NavItem[];
  /** The main site (https://bilim.biz); empty when unknown. */
  mainOrigin: string;
}

export interface HeroStats {
  teachers: number;
  exams: number;
  events: number;
  albums: number;
}

export interface HomeHeroProps {
  school: School;
  stats: HeroStats;
  /** The school's cover, else the first photo of its latest album; null hides it. */
  picture: ImageRef | null;
  nextEvent: SchoolEvent | null;
  locale: string;
}

export interface PageHeaderProps {
  title: string;
  lead?: string;
}

/** The four parts that differ between templates; the pages between them are shared. */
export interface TemplateSlots {
  Header: ComponentType<{ site: SiteInfo }>;
  HomeHero: ComponentType<HomeHeroProps>;
  PageHeader: ComponentType<PageHeaderProps>;
  Footer: ComponentType<{ site: SiteInfo }>;
  /** next/font classes that define --font-t-body and --font-t-display. */
  fontClass: string;
}
