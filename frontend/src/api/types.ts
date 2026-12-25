/**
 * Provisional API envelope types reflecting `docs/frontend-api-integration.md`.
 *
 * NO verified OpenAPI specification exists yet. Replace these placeholders
 * with generated types (`openapi-typescript`) once the backend contract gate
 * passes.
 */

export interface ProvisionalApiErrorBody {
  code?: string;
  message?: string;
  details?: Record<string, string[] | string>;
  request_id?: string;
}

export interface ProvisionalApiErrorEnvelope {
  error?: ProvisionalApiErrorBody;
}

export interface ProvisionalPaginationMeta {
  page: number;
  per_page: number;
  total?: number;
}
