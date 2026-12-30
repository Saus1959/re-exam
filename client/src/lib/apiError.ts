import axios from "axios";

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;
  requestId: string | null;

  constructor(
    status: number,
    code: string,
    message: string,
    details: unknown = null,
    requestId: string | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export function parseAxiosError(err: unknown): ApiError {
  if (err instanceof ApiError) {
    return err;
  }

  if (!axios.isAxiosError(err)) {
    return new ApiError(
      0,
      "INTERNAL_ERROR",
      err instanceof Error ? err.message : "Request failed",
    );
  }

  const status = err.response?.status ?? 0;
  const rawHeaderId = err.response?.headers?.["x-request-id"];
  const headerRequestId = typeof rawHeaderId === "string" ? rawHeaderId : null;
  const data: unknown = err.response?.data;

  if (typeof data === "object" && data !== null && "error" in data) {
    const errField = (data as { error?: unknown }).error;

    if (typeof errField === "object" && errField !== null) {
      const structured = errField as {
        code?: unknown;
        message?: unknown;
        details?: unknown;
        requestId?: unknown;
      };
      return new ApiError(
        status,
        typeof structured.code === "string"
          ? structured.code
          : "INTERNAL_ERROR",
        typeof structured.message === "string"
          ? structured.message
          : "Request failed",
        structured.details ?? null,
        typeof structured.requestId === "string"
          ? structured.requestId
          : headerRequestId,
      );
    }

    if (typeof errField === "string") {
      return new ApiError(status, errField, errField, null, headerRequestId);
    }
  }

  return new ApiError(
    status,
    status === 0 ? "NETWORK_ERROR" : "INTERNAL_ERROR",
    err.message || "Request failed",
    null,
    headerRequestId,
  );
}
