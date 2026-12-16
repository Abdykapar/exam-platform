import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import AdminShell from "@/components/admin/AdminShell";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("teach") };
}

// TODO(i18n): the sidebar and /admin/school are translated; the other admin pages are still English-only.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
