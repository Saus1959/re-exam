import axios from "axios";
import type { AxiosResponse } from "axios";
import { connection } from "next/dist/server/web/exports";
import { cookies, headers } from "next/headers";

type ErrorMeta = {
  code: string;
  message: string;
  requestId: string | null;
};

const http = axios.create({
  baseURL: process.env.API_URL ?? "http://localhost:4000",
  validateStatus: () => true,
});

function extractErrorMeta(res: AxiosResponse<unknown>): ErrorMeta {
  const headerRequestId =
    typeof res.headers["x-request-id"] === "string"
      ? res.headers["x-request-id"]
      : null;

  const data = res.data;
  if (typeof data === "object" && data !== null && "error" in data) {
    const errField = (data as { error?: unknown }).error;

    if (typeof errField === "object" && errField !== null) {
      const structured = errField as {
        code?: unknown;
        message?: unknown;
        requestId?: unknown;
      };
      return {
        code:
          typeof structured.code === "string"
            ? structured.code
            : "INTERNAL_ERROR",
        message:
          typeof structured.message === "string"
            ? structured.message
            : "Request failed",
        requestId:
          typeof structured.requestId === "string"
            ? structured.requestId
            : headerRequestId,
      };
    }

    if (typeof errField === "string") {
      return {
        code: errField,
        message: errField,
        requestId: headerRequestId,
      };
    }
  }

  return {
    code: "INTERNAL_ERROR",
    message: res.statusText || "Request failed",
    requestId: headerRequestId,
  };
}

export async function serverApi<T>(
  path: string,
  options: { method?: "GET" | "POST"; data?: unknown } = {},
): Promise<T | null> {
  const cookie = (await cookies()).toString();
  const incomingHeaders = await headers();
  let requestId = incomingHeaders.get("x-request-id");
  if (!requestId) {
    await connection();
    requestId = crypto.randomUUID();
  }
  const method = options.method ?? "GET";

  const reqHeaders: Record<string, string> = {
    "x-request-id": requestId,
  };
  if (cookie) {
    reqHeaders.cookie = cookie;
  }

  try {
    const res = await http.request<T>({
      url: path,
      method,
      data: options.data,
      headers: reqHeaders,
    });

    if (res.status >= 200 && res.status < 300) {
      return res.data;
    }

    if (res.status >= 500) {
      const meta = extractErrorMeta(res);
      console.error("[serverApi] upstream error", {
        method,
        path,
        status: res.status,
        ...meta,
      });
    }

    return null;
  } catch (err) {
    console.error("[serverApi] network error", {
      method,
      path,
      requestId,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}
