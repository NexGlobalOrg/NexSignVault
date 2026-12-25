import { useCallback, useEffect, useState } from "react";

import type { Contact } from "@nexsignvault/validation/contacts";

import type { ContactPort } from "@/modules/contacts/application/contact-port.js";

/**
 * Search context for a workspace contact request.
 *
 * @remarks
 * Workspace identity also causes the current request to be restarted.
 *
 */
interface ContactQuery {
  /**
   * Server-side search text.
   *
   * @remarks The port forwards this to the list operation.
   *
   */
  readonly search: string;
  /**
   * Server-side status filter.
   *
   * @remarks The all sentinel requests all contact statuses.
   *
   */
  readonly status: string;
  /**
   * Active workspace identity.
   *
   * @remarks A change aborts the previous effect-owned list request.
   *
   */
  readonly workspaceId: string;
}

/**
 * Loads and refreshes a workspace contact collection through its port.
 *
 * @remarks
 * Effect cleanup aborts obsolete list requests; mutation failures retain the
 * existing collection and expose the same recoverable error state.
 *
 * @param contacts - Workspace-scoped contact operations.
 *
 * @param query - Search, filter and workspace identity for the collection.
 *
 * @param query.search - Current server-side search query.
 *
 * @param query.status - Current status filter.
 *
 * @param query.workspaceId - Workspace identity used to restart the list request.
 *
 * @returns Collection state and the mutation runner.
 *
 */
export function useContactCollection(
  contacts: ContactPort,
  query: ContactQuery,
) {
  const { search, status, workspaceId } = query;
  const [items, setItems] = useState<Contact[]>([]);
  const [isPending, setIsPending] = useState(true);
  const [hasError, setHasError] = useState(false);
  const reload = useCallback(
    async (signal = new AbortController().signal) => {
      setIsPending(true);
      setHasError(false);
      try {
        const result = await contacts.list(search, status, signal);
        setItems(result.items);
      } catch {
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted) setHasError(true);
      } finally {
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted) setIsPending(false);
      }
    },
    [contacts, search, status],
  );
  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => {
      controller.abort();
    };
  }, [reload, workspaceId]);

  /**
   * Runs a mutation and reloads the current filtered collection.
   *
   * @remarks
   * Errors leave form values available and set the collection error state.
   *
   * @param operation - Port operation requiring a cancellation signal.
   *
   * @returns A promise that settles after the mutation and attempted reload.
   *
   */
  async function act(operation: (signal: AbortSignal) => Promise<Contact>) {
    const controller = new AbortController();
    try {
      await operation(controller.signal);
      await reload();
    } catch {
      setHasError(true);
    }
  }
  return { items, isPending, hasError, act };
}

/**
 * Collection state shared by the contact presentation components.
 *
 * @remarks
 * The mutation runner keeps request failures in the collection feedback.
 *
 */
export type ContactCollectionState = ReturnType<typeof useContactCollection>;
