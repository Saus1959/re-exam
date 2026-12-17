import axios from "axios";

export interface ApiResult {
  ok: boolean;
  error?: string;
  data?: Record<string, unknown>;
}

/** Small axios wrapper for client components. Errors are API error codes. */
export async function api(
  url: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<ApiResult> {
  try {
    // Same-origin request: the browser sends the session cookie itself.
    const res = await axios.request({ url, method, data: body, validateStatus: () => true });
    const data = (res.data && typeof res.data === "object" ? res.data : {}) as Record<string, unknown>;
    if (res.status >= 200 && res.status < 300) return { ok: true, data };
    return { ok: false, error: typeof data.error === "string" ? data.error : "generic" };
  } catch {
    return { ok: false, error: "network" };
  }
}

export function setLocaleCookie(locale: string): void {
  document.cookie = `locale=${locale}; path=/; max-age=31536000; samesite=lax`;
}
