export type Role = "admin" | "author" | "user";
export type Locale = "en" | "az";

export interface Localized {
  en: string;
  az: string;
}

export interface QuestionInput {
  text: Localized;
  options: Localized[];
  correctIndex: number;
  /** Shown to the student after the exam. Code blocks use ``` fences. */
  explanation?: Localized;
}

export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export interface CategoryInput {
  slug: string;
  name: Localized;
  description: Localized;
  order: number;
}

export interface ExamInput {
  category: string;
  difficulty: Difficulty;
  title: Localized;
  description: Localized;
  durationMinutes: number;
  passingScore: number;
  published: boolean;
  questions: QuestionInput[];
}

export interface ExamDTO extends ExamInput {
  id: string;
  author?: string | null;
  source?: "official" | "community";
  status?: "draft" | "published" | "archived";
  publishedAt?: string | null;
  archivedAt?: string | null;
}

export type AttemptStatus = "in_progress" | "finished";

export interface AttemptDTO {
  id: string;
  userId: string;
  examId: string;
  examTitle: Localized;
  answers: number[];
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  finishedAt: string | null;
}

export interface AttemptWithUser extends AttemptDTO {
  userName: string;
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}
