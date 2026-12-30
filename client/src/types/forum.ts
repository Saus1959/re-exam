export type Role = "admin" | "author" | "user";

export type ExamSource = "official" | "community";
export type ExamStatus = "draft" | "published" | "archived";
export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface LocalizedText {
  az: string;
  en: string;
}

export interface AuthorApplicationDTO {
  id: string;
  topics: string[];
  bio: string;
  portfolioUrl: string;
  status: ApplicationStatus;
  rejectReason: string;
  reviewedAt: string | null;
  createdAt: string;
}

export interface MyAuthorApplicationResponse {
  application: AuthorApplicationDTO | null;
  canApply: boolean;
  cooldownUntil: string | null;
}

export interface AdminAuthorApplicationDTO extends AuthorApplicationDTO {
  user: {
    _id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    role: Role;
  };
  reviewedBy: {
    _id: string;
    name: string;
    email: string;
  } | null;
}

export interface MyExamDTO {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  durationMinutes: number;
  passingScore: number;
  author?: string | null;
  source?: "official" | "community";
  status?: "draft" | "published" | "archived";
  published: boolean;
  publishedAt: string | null;
  archivedAt: string | null;
  questionCount: number;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommentDTO {
  id: string;
  text: string;
  author: {
    id: string;
    name: string;
    role: Role;
  };
  isExamAuthor: boolean;
  isMine: boolean;
  isEdited: boolean;
  editedAt: string | null;
  createdAt: string;
}

export interface CommentsResponse {
  items: CommentDTO[];
  limit: number | null;
  isUnlimited: boolean;
  myCount: number;
  myCommentsLeft: number | null;
}

export interface AuditLogDTO {
  _id: string;
  actor: {
    userId: string;
    role: Role;
    name: string;
    email: string;
  };
  action: string;
  target: {
    type: "application" | "test" | "user" | "comment";
    id: string;
    label: string;
  };
  meta: Record<string, unknown>;
  requestId: string;
  createdAt: string;
}

export interface AuditLogPage {
  items: AuditLogDTO[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
