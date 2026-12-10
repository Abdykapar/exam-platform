import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import VerifyView from "@/components/site/VerifyView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("verify") };
}

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  return <VerifyView initialId={id ?? ""} />;
}
