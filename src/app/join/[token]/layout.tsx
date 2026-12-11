import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("joinSchool"), robots: { index: false } };
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
