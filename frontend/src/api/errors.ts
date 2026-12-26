import axios from "axios";
import type { ProvisionalApiErrorEnvelope } from "./types";

export type NormalizedErrorKind =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "rate_limited"
  | "server"
  | "network"
  | "unknown";

export interface NormalizedApiError {
  kind: NormalizedErrorKind;
  status: number | null;
  code: string | null;
  message: string;
  details: Record<string, string[] | string> | null;
  requestId: string | null;
}

/**
 * Normalizes HTTP and network errors into safe user-facing descriptors.
 * Never returns raw response bodies, stack traces, or sensitive payloads.
 */
export function mapApiError(error: unknown): NormalizedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      kind: "unknown",
      status: null,
      code: null,
      message: "An unexpected error occurred.",
      details: null,
      requestId: null,
    };
  }

  if (!error.response) {
    return {
      kind: "network",
      status: null,
      code: "network_error",
      message: "Unable to reach the server. Check your connection and try again.",
      details: null,
      requestId: null,
    };
  }

  const status = error.response.status;
  const envelope = error.response.data as ProvisionalApiErrorEnvelope | undefined;
  const body = envelope?.error;
  const requestId =
    body?.request_id ??
    (typeof error.response.headers?.["x-request-id"] === "string"
      ? error.response.headers["x-request-id"]
      : null);

  const code = body?.code ?? null;
  const details = body?.details ?? null;

  switch (status) {
    case 400:
      return {
        kind: "validation",
        status,
        code,
        message: body?.message || "The request could not be processed. Check your input and retry.",
        details,
        requestId,
      };
    case 401:
      return {
        kind: "unauthorized",
        status,
        code,
        message:
          code === "invalid_credentials"
            ? "Email or password is invalid."
            : "Your session has expired or is not authenticated. Please sign in.",
        details: null,
        requestId,
      };
    case 403:
      return {
        kind: "forbidden",
        status,
        code,
        message: "You do not have permission to perform this action.",
        details: null,
        requestId,
      };
    case 404:
      return {
        kind: "not_found",
        status,
        code,
        message: "The requested resource was not found or is unavailable.",
        details: null,
        requestId,
      };
    case 409:
      return {
        kind: "conflict",
        status,
        code,
        message: body?.message || "This record conflicted with a newer change. Refresh and retry.",
        details,
        requestId,
      };
    case 422:
      return {
        kind: "validation",
        status,
        code,
        message: body?.message || "Please review the highlighted fields and try again.",
        details,
        requestId,
      };
    case 429:
      return {
        kind: "rate_limited",
        status,
        code,
        message: "Too many requests. Please wait a moment and try again.",
        details: null,
        requestId,
      };
    default:
      if (status >= 500) {
        return {
          kind: "server",
          status,
          code,
          message: "The server encountered an error. Please try again later.",
          details: null,
          requestId,
        };
      }
      return {
        kind: "unknown",
        status,
        code,
        message: body?.message || "The request could not be completed.",
        details: null,
        requestId,
      };
  }
}
