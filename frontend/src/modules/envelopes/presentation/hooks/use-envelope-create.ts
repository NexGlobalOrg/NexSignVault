import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import {
  envelopeQueryKeys,
  type EnvelopeCreateCommand,
  type EnvelopeCreationPort,
  type EnvelopeCreationResult,
} from "@/modules/envelopes/application/index.js";
import {
  EnvelopeFilters,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Creation capability required by the envelope mutation hook.
 *
 * @remarks
 * The composition root supplies the HTTP-backed port operation.
 *
 */
interface EnvelopeCreateDependencies {
  /**
   * Creates envelopes through the application-owned creation port.
   *
   * @remarks
   * The mutation receives a validated command and returns the normalized result.
   *
   */
  readonly createEnvelope: EnvelopeCreationPort["create"];
}

/**
 * Describes app actions needed after successful envelope creation.
 *
 * @remarks
 * The feature mutation coordinates cache invalidation with transient UI state.
 *
 */
interface EnvelopeCreateCallbacks {
  /**
   * Resets the active list filter.
   *
   * @remarks
   * The created draft should not be hidden by an earlier filter.
   *
   */
  readonly onFilter: (filter: EnvelopeFilter) => void;

  /**
   * Resets the list search.
   *
   * @remarks
   * The new draft should not be hidden by an earlier search.
   *
   */
  readonly onSearch: (search: string) => void;

  /**
   * Selects the envelope list page.
   *
   * @remarks
   * It runs only after the API confirms creation.
   *
   */
  readonly setSection: () => void;

  /**
   * Displays localized success feedback.
   *
   * @remarks
   * The caller supplies already translated text.
   *
   */
  readonly showToast: (message: string) => void;

  /**
   * Translates the stable success message key.
   *
   * @remarks
   * Business content returned by the API is not translated.
   *
   */
  readonly t: NexSignVaultTranslate;
}

/**
 * Creates envelopes and refreshes the active workspace collection.
 *
 * @remarks
 * Failed API results do not invalidate queries or alter navigation state.
 *
 * @param dependencies - Application ports bound at the composition root.
 *
 * @param workspaceId - Cache scope associated with the current workspace.
 *
 * @param callbacks - State and localized feedback actions.
 *
 * @returns An async action matching the envelope creation contract.
 *
 */
export function useEnvelopeCreate(
  dependencies: EnvelopeCreateDependencies,
  workspaceId: string,
  callbacks: EnvelopeCreateCallbacks,
) {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: dependencies.createEnvelope,
  });

  /**
   * Submits a create command and updates list state after success.
   *
   * @remarks
   * The query cache is invalidated before the successful form closes itself.
   *
   * @param request - Validated application create command.
   *
   * @returns The normalized success or failure result.
   *
   */
  async function createEnvelope(
    request: EnvelopeCreateCommand,
  ): Promise<EnvelopeCreationResult> {
    const result = await createMutation.mutateAsync(request);
    const wasCreated = result.success;

    if (!wasCreated) {
      return result;
    }

    await queryClient.invalidateQueries({
      queryKey: envelopeQueryKeys.workspace(workspaceId),
    });
    callbacks.onFilter(EnvelopeFilters.All);
    callbacks.onSearch("");
    callbacks.setSection();
    callbacks.showToast(callbacks.t("common:toast.createDraftSuccess"));
    return result;
  }

  return createEnvelope;
}
