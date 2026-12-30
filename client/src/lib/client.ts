import axios from "axios";

export interface ApiResult {
  ok: boolean;
  status?: number;
  error?: string;
  message?: string;
  details?: unknown;
  requestId?: string | null;
  data?: Record<string, unknown>;
}

function parseErrorResult(
  status: number,
  data: Record<string, unknown>,
  rawRequestId: unknown,
): ApiResult {
  const headerRequestId =
    typeof rawRequestId === "string" ? rawRequestId : null;
  const errField = data.error;

  if (typeof errField === "object" && errField !== null) {
    const structured = errField as {
      code?: unknown;
      message?: unknown;
      details?: unknown;
      requestId?: unknown;
    };
    return {
      ok: false,
      status,
      error: typeof structured.code === "string" ? structured.code : "generic",
      message:
        typeof structured.message === "string" ? structured.message : undefined,
      details: structured.details ?? null,
      requestId:
        typeof structured.requestId === "string"
          ? structured.requestId
          : headerRequestId,
    };
  }

  return {
    ok: false,
    status,
    error: typeof errField === "string" ? errField : "generic",
    requestId: headerRequestId,
  };
}

/** Small axios wrapper for client components. Errors are API error codes. */
export async function api(
  url: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<ApiResult> {
  try {
    const res = await axios.request({
      url,
      method,
      data: body,
      validateStatus: () => true,
    });
    const data = (
      res.data && typeof res.data === "object" ? res.data : {}
    ) as Record<string, unknown>;

    if (res.status >= 200 && res.status < 300) {
      return { ok: true, status: res.status, data };
    }

    return parseErrorResult(res.status, data, res.headers["x-request-id"]);
  } catch {
    return { ok: false, error: "network" };
  }
}

export function setLocaleCookie(locale: string): void {
  document.cookie = `locale=${locale}; path=/; max-age=31536000; samesite=lax`;
}
