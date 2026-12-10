import Link from "next/link";
import { useTranslations } from "next-intl";
import Navbar from "@/components/Navbar";
import { MiniFooter } from "@/components/site/Brand";

export default function ExamNotFound() {
  const t = useTranslations("exam");
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 max-w-xl w-full mx-auto py-24 px-4 text-center">
        <h1 className="text-[32px] font-extrabold tracking-tight mb-2">{t("notFoundTitle")}</h1>
        <p className="text-ink-600 mb-6">{t("notFoundText")}</p>
        <Link href="/exams" className="btn-primary">{t("browse")}</Link>
      </main>
      <MiniFooter />
    </div>
  );
}
