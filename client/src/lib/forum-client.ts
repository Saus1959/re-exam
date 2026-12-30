export type ForumLocale = "az" | "en";

const ERROR_COPY: Record<ForumLocale, Record<string, string>> = {
  en: {
    TOO_MANY_REQUESTS: "Too many requests. Please try again later.",
    ROUTE_NOT_FOUND: "Requested route was not found.",
    INVALID_JSON: "Invalid request format.",
    PAYLOAD_TOO_LARGE: "Request payload is too large.",
    INVALID_ID: "Invalid identifier.",
    DUPLICATE_ENTRY: "This record already exists.",
    VALIDATION_ERROR: "Please check the entered data.",
    INTERNAL_ERROR:
      "Something went wrong on the server. Please try again later.",
    UNAUTHORIZED: "Please sign in to continue.",
    FORBIDDEN: "You do not have permission to perform this action.",
    NOT_FOUND: "Item not found.",
    EMAIL_NOT_VERIFIED: "Please verify your email address first.",
    ALREADY_AUTHOR: "You already have author permissions.",
    APPLICATION_PENDING: "You already have a pending application.",
    APPLICATION_COOLDOWN: "Please wait before submitting a new application.",
    APPLICATION_ALREADY_REVIEWED: "This application has already been reviewed.",
    USER_NOT_AUTHOR: "This user does not have the author role.",
    EXAM_NOT_READY_TO_PUBLISH:
      "Add at least one valid question before publishing.",
    TEST_NOT_PUBLISHED: "Comments are available only on published exams.",
    COMMENT_LIMIT_REACHED:
      "You have reached the 2-comment limit for this exam.",
    DEFAULT: "Could not complete request. Please try again.",
  },
  az: {
    TOO_MANY_REQUESTS:
      "Çox sayda sorğu göndərdiniz. Bir az sonra yenidən cəhd edin.",
    ROUTE_NOT_FOUND: "Sorğu edilən ünvan tapılmadı.",
    INVALID_JSON: "Göndərilən məlumatların formatı yanlışdır.",
    PAYLOAD_TOO_LARGE: "Göndərilən məlumatın həcmi çox böyükdür.",
    INVALID_ID: "Yanlış identifikator.",
    DUPLICATE_ENTRY: "Bu məlumat artıq mövcuddur.",
    VALIDATION_ERROR: "Daxil edilən məlumatlar düzgün deyil.",
    INTERNAL_ERROR: "Server xətası baş verdi. Bir az sonra yenidən cəhd edin.",
    UNAUTHORIZED: "Davam etmək üçün hesaba daxil olun.",
    FORBIDDEN: "Bu əməliyyat üçün icazəniz yoxdur.",
    NOT_FOUND: "Məlumat tapılmadı.",
    EMAIL_NOT_VERIFIED: "Əvvəlcə e-poçt ünvanınızı təsdiqləyin.",
    ALREADY_AUTHOR: "Sizdə artıq müəllif hüququ var.",
    APPLICATION_PENDING: "Artıq baxılmaqda olan müraciətiniz var.",
    APPLICATION_COOLDOWN: "Yeni müraciət göndərmək üçün bir az gözləyin.",
    APPLICATION_ALREADY_REVIEWED: "Bu müraciət artıq nəzərdən keçirilib.",
    USER_NOT_AUTHOR: "Bu istifadəçinin müəllif rolu yoxdur.",
    EXAM_NOT_READY_TO_PUBLISH:
      "Dərc etməzdən əvvəl ən azı bir düzgün sual əlavə edin.",
    TEST_NOT_PUBLISHED: "Şərhlər yalnız dərc edilmiş testlərdə mümkündür.",
    COMMENT_LIMIT_REACHED: "Bu test üçün 2 şərh limitinə çatdınız.",
    DEFAULT: "Əməliyyat alınmadı. Yenidən cəhd edin.",
  },
};

export async function readForumErrorCode(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === "string") return data.error;
    if (typeof data?.error?.code === "string") return data.error.code;
  } catch {
    return "DEFAULT";
  }
  return "DEFAULT";
}

export function getForumErrorMessage(
  code: string,
  locale: ForumLocale,
): string {
  return ERROR_COPY[locale][code] ?? ERROR_COPY[locale].DEFAULT;
}

export function formatForumDate(
  iso: string | null | undefined,
  locale: ForumLocale,
): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(locale === "az" ? "az-AZ" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function extractArray<T>(
  data: unknown,
  keys: string[] = ["items"],
): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
}

export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
