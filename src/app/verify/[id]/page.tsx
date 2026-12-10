import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import VerifyView from "@/components/site/VerifyView";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("verify") };
}

export default async function VerifyIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VerifyView initialId={decodeURIComponent(id)} />;
}
