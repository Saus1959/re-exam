import { serverApi } from "@/lib/server-api";
import { isObjectId } from "@/lib/utils";
import type { ExamDTO } from "@/types";

export async function listExams(onlyPublished: boolean): Promise<ExamDTO[]> {
  return (await serverApi<ExamDTO[]>(`/api/exams${onlyPublished ? "?published=1" : ""}`)) ?? [];
}

export async function getExam(id: string): Promise<ExamDTO | null> {
  return isObjectId(id) ? serverApi<ExamDTO>(`/api/exams/${id}`) : null;
}
