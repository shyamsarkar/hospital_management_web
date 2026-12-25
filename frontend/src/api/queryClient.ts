import { QueryClient } from "@tanstack/react-query";
import { mapApiError } from "./errors";

/**
 * Shared TanStack Query client for server-state caching.
 * Avoids automatic retries on 4xx client/auth/permission errors and never
 * retries non-idempotent mutations automatically.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const mapped = mapApiError(error);
          if (
            mapped.kind === "unauthorized" ||
            mapped.kind === "forbidden" ||
            mapped.kind === "not_found" ||
            mapped.kind === "validation" ||
            mapped.kind === "conflict"
          ) {
            return false;
          }
          return failureCount < 1;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
