import { useCallback } from "react";

import type { Contact } from "@nexsignvault/validation/contacts";

import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { useScopedCollectionQuery } from "@/shared/hooks/use-scoped-collection-query.js";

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
 * Creates the contact mutation runner for a scoped collection query.
 *
 * @remarks
 * Mutation errors remain associated with the query that initiated them.
 *
 * @param reload - Refreshes the current query.
 *
 * @param reportError - Associates a failed mutation with its query.
 *
 * @returns A runner for contact mutations followed by a collection refresh.
 *
 */
function useContactMutation(
  reload: (signal?: AbortSignal) => Promise<void>,
  reportError: () => void,
) {
  return useCallback(
    async (operation: (signal: AbortSignal) => Promise<Contact>) => {
      const controller = new AbortController();
      try {
        await operation(controller.signal);
        await reload();
      } catch {
        reportError();
      }
    },
    [reload, reportError],
  );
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
  const queryKey = JSON.stringify([workspaceId, search, status]);
  const load = useCallback(
    (signal: AbortSignal) => contacts.list(search, status, signal),
    [contacts, search, status],
  );
  const collection = useScopedCollectionQuery(queryKey, load);
  const act = useContactMutation(collection.reload, collection.reportError);
  return { ...collection, act };
}

/**
 * Collection state shared by the contact presentation components.
 *
 * @remarks
 * The mutation runner keeps request failures in the collection feedback.
 *
 */
export type ContactCollectionState = ReturnType<typeof useContactCollection>;
