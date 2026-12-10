import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import AdminShell from "@/components/admin/AdminShell";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("teach") };
}

// TODO(i18n): the teacher/admin area is still English-only; its strings are not in messages/*.json yet.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
