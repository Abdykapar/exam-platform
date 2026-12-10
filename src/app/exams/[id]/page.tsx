import { notFound } from "next/navigation";
import { getPublicExam, isNotFound } from "@/lib/server-api";
import ExamDetail from "@/components/exam/ExamDetail";

// Rendered on the server so the exam's title and description are in the HTML for search engines.
export default async function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await getPublicExam(id);
  if (isNotFound(res)) notFound();
  // On a network/server error the client shows the error state and can retry
  return <ExamDetail id={id} initialExam={res.ok ? res.data : null} />;
}
