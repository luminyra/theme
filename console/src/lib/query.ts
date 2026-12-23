import { MutationCache, QueryCache, QueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import { invalidates, shouldRetry, unauthorized } from "./cache";

// The meta of a console's mutations. A console that uses createQueryClient
// registers it with TanStack Query:
//
//   declare module "@tanstack/react-query" {
//     interface Register { mutationMeta: ConsoleMutationMeta }
//   }
export interface ConsoleMutationMeta extends Record<string, unknown> {
  // inline marks a mutation whose error its form or dialog shows.
  inline?: boolean;
  // invalidates is what a success refreshes: false nothing (a probe, a
  // test, a refresh that changes no list), a list of key prefixes just
  // those, and when absent every query but config and me.
  invalidates?: false | QueryKey[];
}

// createQueryClient makes a console's query client.
//
// A request refused with 401 means the session ended (expired, revoked or
// signed out elsewhere): onExpired then signs out and shows the sign-in
// page. Signing in itself, whose keys start with "me", says so on its own
// page and is left alone.
//
// A successful change refreshes the lists its meta names, or every list on
// screen; a change that fails says why in a toast, unless its form shows
// the error itself. changedAnyway says that a change that failed may have
// changed something all the same, so that the lists are read again too.
// Queries retry once, and only network and server failures.
export function createQueryClient({ onExpired, changedAnyway }: { onExpired: () => void; changedAnyway?: (error: Error) => boolean }): QueryClient {
  const expired = (error: unknown, key?: QueryKey) => {
    if (unauthorized(error) && key?.[0] !== "me") onExpired();
  };
  const refresh = (meta: unknown) => {
    const { invalidates: named } = (meta ?? {}) as ConsoleMutationMeta;
    if (named === false) return;
    return client.invalidateQueries({ predicate: (q) => invalidates(named, q.queryKey) });
  };
  const client: QueryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 10_000, retry: shouldRetry } },
    queryCache: new QueryCache({ onError: (error, query) => expired(error, query.queryKey) }),
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, mutation) => refresh(mutation.meta),
      onError: (error, _variables, _context, mutation) => {
        expired(error, mutation.options.mutationKey);
        if (changedAnyway?.(error)) void refresh(mutation.meta);
        if (!(mutation.meta as ConsoleMutationMeta | undefined)?.inline && !unauthorized(error)) toast.error(error.message);
      },
    }),
  });
  return client;
}
