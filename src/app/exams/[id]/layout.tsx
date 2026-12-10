import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { getPublicExam, isNotFound } from "@/lib/server-api";

/** Title and description for the exam page and its take/results pages. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const res = await getPublicExam(id);
  // absolute: the /exams layout's plain title would otherwise stop the root "%s — Bilim" template
  if (res.ok) return { title: { absolute: `${res.data.title} — Bilim` }, description: res.data.description || undefined };
  if (isNotFound(res)) return { title: { absolute: `${(await getTranslations("meta"))("examNotFound")} — Bilim` } };
  return {};
}

export default function ExamLayout({ children }: { children: ReactNode }) {
  return children;
}
