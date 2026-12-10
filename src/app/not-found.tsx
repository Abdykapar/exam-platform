import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SimplePage from "@/components/site/SimplePage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("notFound") };
}

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <SimplePage title={t("title")} actions={[{ href: "/", label: t("home"), primary: true }, { href: "/exams", label: t("browse") }]}>
      {t("text")}
    </SimplePage>
  );
}
