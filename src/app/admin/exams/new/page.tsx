"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api";
import ExamForm from "@/components/admin/ExamForm";

export default function NewExamPage() {
  const router = useRouter();
  const t = useTranslations("adminExams");

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link href="/admin/exams" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-brand-600 mb-2">
          <ChevronLeft size={15} /> {t("allExams")}
        </Link>
        <h1 className="text-[30px] font-extrabold tracking-tight text-ink-900">{t("new")}</h1>
        <p className="text-sm text-ink-600 mt-1">{t("newLead")}</p>
      </div>
      <ExamForm
        submitLabel={t("createSubmit")}
        onSubmit={async input => {
          const res = await api.exams.create(input);
          router.push(`/admin/exams/${res.data.exam._id}?tab=questions`);
        }}
      />
    </div>
  );
}
