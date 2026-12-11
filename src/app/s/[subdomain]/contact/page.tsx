import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPublicSchool } from "@/lib/server-api";
import ContactList from "@/components/school/ContactList";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("school"))("contact") };
}

export default async function SchoolContact({ params }: { params: Promise<{ subdomain: string }> }) {
  const r = await getPublicSchool((await params).subdomain);
  if (!r.ok) return null;
  const t = await getTranslations("school");
  return (
    <section className="card rounded-[20px] p-6 sm:p-8 flex flex-col gap-4">
      <h1 className="text-[28px] font-extrabold tracking-tight">{t("contactTitle")}</h1>
      <ContactList school={r.data.school} />
    </section>
  );
}
