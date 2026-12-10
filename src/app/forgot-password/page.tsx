import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import SimplePage from "@/components/site/SimplePage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("forgot") };
}

// TODO(backend): no password-reset endpoints yet. To build the email flow add
// POST /api/auth/forgot-password { email } and POST /api/auth/reset-password { token, password }.
export default async function ForgotPasswordPage() {
  const t = await getTranslations("forgot");
  return <SimplePage title={t("title")} actions={[{ href: "/login", label: t("back"), primary: true }]}>{t("text")}</SimplePage>;
}
