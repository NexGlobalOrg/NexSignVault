import { useCallback } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePort } from "@/modules/templates/application/template-port.js";
import { useScopedCollectionQuery } from "@/shared/hooks/use-scoped-collection-query.js";

/**
 * Inputs required to load and mutate the active template collection.
 *
 * @remarks
 * Search, status, and workspace changes each trigger an abortable list request.
 *
 */
interface UseTemplateCollectionProps {
  /**
   * Application port for template operations.
   *
   * @remarks It keeps presentation independent of concrete transport adapters.
   *
   */
  readonly templates: TemplatePort;
  /**
   * Current user-entered search expression.
   *
   * @remarks Changes cancel and replace the active collection query.
   *
   */
  readonly search: string;
  /**
   * Current lifecycle filter value.
   *
   * @remarks The port translates the value into the HTTP query contract.
   *
   */
  readonly status: string;
  /**
   * Identifier of the active workspace.
   *
   * @remarks It prevents stale workspace requests from updating the view.
   *
   */
  readonly workspaceId: string;
}

/**
 * Collection state and mutations for the templates page.
 *
 * @remarks
 * Recoverable request failures are represented explicitly for the UI.
 *
 */
interface TemplateCollectionState {
  /**
   * Current records matching the query.
   *
   * @remarks The array is replaced only after a successful list response.
   *
   */
  readonly items: readonly Template[];
  /**
   * Whether the current collection request is pending.
   *
   * @remarks Initial and replacement requests use the same pending state.
   *
   */
  readonly isPending: boolean;
  /**
   * Whether a successful collection response has been received.
   *
   * @remarks An empty response is also usable data during refresh.
   *
   */
  readonly hasData: boolean;
  /**
   * Whether the latest collection request failed.
   *
   * @remarks Cancellation does not set this recoverable error state.
   *
   */
  readonly hasError: boolean;
  /**
   * Reloads records and optionally observes a caller signal.
   *
   * @remarks An aborted request does not replace state or report an error.
   *
   */
  readonly reload: (signal?: AbortSignal) => Promise<void>;
  /**
   * Runs a mutation and refreshes records on success.
   *
   * @remarks Failed mutations retain the collection and expose an error state.
   *
   */
  readonly mutate: (
    operation: (signal: AbortSignal) => Promise<Template>,
  ) => Promise<boolean>;
}

/**
 * Runs template mutations and retains query-scoped failure feedback.
 *
 * @remarks
 * Successful mutations refresh the current filtered collection.
 *
 * @param reload - Refreshes the current query.
 *
 * @param reportError - Associates a failed mutation with its query.
 *
 * @returns A mutation runner that reports whether the operation succeeded.
 *
 */
function useTemplateMutation(
  reload: TemplateCollectionState["reload"],
  reportError: () => void,
) {
  return useCallback(
    async (operation: (signal: AbortSignal) => Promise<Template>) => {
      try {
        await operation(new AbortController().signal);
        await reload();
        return true;
      } catch {
        reportError();
        return false;
      }
    },
    [reload, reportError],
  );
}

/**
 * Owns abortable template queries and collection mutation feedback.
 *
 * @remarks
 * This hook depends only on the application port, not HTTP or mock storage.
 *
 * @param props - Port and active collection query inputs.
 *
 * @returns Current template records and their asynchronous state.
 *
 */
export function useTemplateCollection(
  props: UseTemplateCollectionProps,
): TemplateCollectionState {
  const { templates, search, status, workspaceId } = props;
  const queryKey = JSON.stringify([workspaceId, search, status]);
  const load = useCallback(
    (signal: AbortSignal) => templates.list(search, status, signal),
    [search, status, templates],
  );
  const collection = useScopedCollectionQuery(queryKey, load);
  const mutate = useTemplateMutation(collection.reload, collection.reportError);
  return {
    ...collection,
    mutate,
  };
}
