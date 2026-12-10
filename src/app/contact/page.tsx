import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SimplePage from "@/components/site/SimplePage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("contact") };
}

// TODO(content): the site owner needs to supply this page's text.
export default async function Page() {
  const t = await getTranslations("info");
  return <SimplePage title={t("contact")} actions={[{ href: "/", label: t("home"), primary: true }]}>{t("soon")}</SimplePage>;
}
