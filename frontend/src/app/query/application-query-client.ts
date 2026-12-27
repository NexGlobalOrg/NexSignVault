import { QueryClient } from "@tanstack/react-query";

/**
 * Creates the application-wide React Query client.
 *
 * @remarks
 * Failed queries retry once and successful results remain fresh briefly.
 *
 * @returns A configured query client for the mounted application.
 *
 */
export function createApplicationQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30_000,
      },
    },
  });
}
