import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import AdminShell from "@/components/admin/AdminShell";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("teach") };
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
