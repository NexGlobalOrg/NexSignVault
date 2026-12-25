import { useCallback, useEffect, useState } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePort } from "@/modules/templates/application/template-port.js";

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
  const [items, setItems] = useState<Template[]>([]);
  const [isPending, setIsPending] = useState(true);
  const [hasError, setHasError] = useState(false);
  const reload = useCallback(
    async (signal = new AbortController().signal) => {
      setIsPending(true);
      setHasError(false);
      try {
        const result = await props.templates.list(
          props.search,
          props.status,
          signal,
        );
        setItems(result.items);
      } catch {
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted) setHasError(true);
      } finally {
        const wasRequestAborted = signal.aborted;
        if (!wasRequestAborted) setIsPending(false);
      }
    },
    [props.search, props.status, props.templates],
  );
  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => {
      controller.abort();
    };
  }, [props.workspaceId, reload]);
  const mutate = useCallback(
    async (operation: (signal: AbortSignal) => Promise<Template>) => {
      try {
        await operation(new AbortController().signal);
        await reload();
        return true;
      } catch {
        setHasError(true);
        return false;
      }
    },
    [reload],
  );
  return { items, isPending, hasError, reload, mutate };
}
