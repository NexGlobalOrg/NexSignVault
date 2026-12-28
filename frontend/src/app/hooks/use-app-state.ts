import { useEffect, useState } from "react";

import type { AppDependencies } from "@/app/contracts/app-dependencies.js";
import { useAppNavigationState } from "@/app/hooks/use-app-navigation-state.js";
import { useCurrentSessionQuery } from "@/app/hooks/use-current-session-query.js";
import { useToastState } from "@/app/hooks/use-toast-state.js";
import { AppSections, type Section } from "@/app/navigation.js";
import type { SessionViewModel } from "@/app/presentation/models/session-view-model.js";
import { getAppConfig, setRuntimeWorkspaceId } from "@/config/app-config.js";
import type { NexSignVaultLanguage } from "@/i18n/resources.js";
import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import {
  EnvelopeFilters,
  useEnvelopeState,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Describes the complete application state exposed to the UI composition.
 *
 * @remarks
 * The locale remains constrained to the supported translation resources.
 *
 */
type AppState = ReturnType<typeof useEnvelopeState> &
  ReturnType<typeof useAppNavigationState> &
  ReturnType<typeof useCurrentSessionQuery> & {
    /**
     * Switches the runtime workspace scope and invalidates workspace queries.
     *
     * @remarks
     * The callback updates shared HTTP configuration and application state.
     *
     */
    readonly switchWorkspace: (workspaceId: string) => void;
    /**
     * Workspace-scoped envelope search capability supplied by composition.
     *
     * @remarks
     * The top bar uses this port without importing its HTTP adapter.
     *
     */
    readonly searchGlobal: AppDependencies["searchGlobal"];
    /**
     * Current supported locale for presentation formatting.
     *
     * @remarks
     * Values are limited to the application's translation resources.
     *
     */
    readonly language: NexSignVaultLanguage;
    /**
     * Clears the current toast message.
     *
     * @remarks
     * The toast hook owns transient notification state.
     *
     */
    readonly clearToast: ReturnType<typeof useToastState>["clearToast"];
    /**
     * Presents a transient toast message.
     *
     * @remarks
     * The message is already localized by its caller.
     *
     */
    readonly showToast: ReturnType<typeof useToastState>["showToast"];
    /**
     * Current toast message, if one is active.
     *
     * @remarks
     * The toast hook owns this transient value.
     *
     */
    readonly toast: ReturnType<typeof useToastState>["message"];
  };

/**
 * Adopts the authorized session workspace when configuration omitted a scope.
 *
 * @remarks
 * Existing configured scopes are never replaced by session initialization.
 *
 * @param session - Validated session presentation, when available.
 *
 * @param setWorkspaceId - Updates the application query scope.
 *
 * @returns Nothing; synchronizes runtime configuration and query scope.
 *
 */
function useWorkspaceResolution(
  session: SessionViewModel | undefined,
  setWorkspaceId: (workspaceId: string) => void,
): void {
  const needsWorkspaceResolution = getAppConfig().workspaceId === undefined;
  const restoredWorkspaceId = session?.activeWorkspace.id;

  useEffect(() => {
    const canResolveWorkspace =
      needsWorkspaceResolution && restoredWorkspaceId !== undefined;
    if (canResolveWorkspace) {
      setRuntimeWorkspaceId(restoredWorkspaceId);
      setWorkspaceId(restoredWorkspaceId);
    }
  }, [needsWorkspaceResolution, restoredWorkspaceId, setWorkspaceId]);
}

/**
 * Checks that session context authorizes the current workspace.
 *
 * @remarks Cached sessions are rejected after explicit access failures.
 *
 * @param sessionState - Session query result.
 *
 * @param workspaceId - Current workspace scope.
 *
 * @returns Whether workspace requests can proceed.
 *
 */
function isWorkspaceAuthorized(
  sessionState: ReturnType<typeof useCurrentSessionQuery>,
  workspaceId: string,
): boolean {
  const isAccessFailure =
    sessionState.sessionErrorCode === "UNAUTHENTICATED" ||
    sessionState.sessionErrorCode === "PERMISSION_DENIED" ||
    sessionState.sessionErrorCode === "WORKSPACE_NOT_FOUND";
  return (
    sessionState.session?.activeWorkspace.id === workspaceId && !isAccessFailure
  );
}

/**
 * Composes navigation, overlay, toast, and envelope server state.
 *
 * @remarks
 * Business data is supplied by the canonical application ports; this hook
 * retains only transient client-side interaction state.
 *
 * @param dependencies - Application capabilities supplied by composition.
 *
 * @returns State and actions consumed by the application shell.
 *
 */
export function useAppState(dependencies: AppDependencies): AppState {
  const { t, language: translatedLanguage } = useNexSignVaultTranslation();
  const language: NexSignVaultLanguage = translatedLanguage;
  const toast = useToastState();
  const navigationState = useAppNavigationState();
  const [workspaceId, setWorkspaceId] = useState(
    getAppConfig().workspaceId ?? "unconfigured-workspace",
  );

  const sessionState = useCurrentSessionQuery({
    getCurrentSession: dependencies.getCurrentSession,
    updatePreferences: dependencies.updateSessionPreferences,
    workspaceId,
  });
  useWorkspaceResolution(sessionState.session, setWorkspaceId);
  const envelopeState = useEnvelopeState(
    dependencies,
    {
      setSection: () => {
        navigationState.changeSection(AppSections.Envelopes);
      },
      showToast: toast.showToast,
      t,
    },
    { workspaceId, enabled: isWorkspaceAuthorized(sessionState, workspaceId) },
  );

  /**
   * Changes the active workspace used by all workspace-scoped HTTP ports.
   *
   * @remarks
   * It updates both runtime configuration and cache scopes through React state.
   *
   * @param nextWorkspaceId - Workspace identifier returned by current session.
   *
   * @returns Nothing; application state and adapters switch scope.
   *
   */
  function switchWorkspace(nextWorkspaceId: string): void {
    setRuntimeWorkspaceId(nextWorkspaceId);
    setWorkspaceId(nextWorkspaceId);
  }

  /**
   * Navigates to a section and resets envelope query controls.
   *
   * @remarks
   * Search and status filters are reset before the next list request.
   *
   * @param nextSection - Destination selected by the user.
   *
   * @returns The section and list query state are updated.
   *
   */
  function changeSection(nextSection: Section): void {
    navigationState.changeSection(nextSection);
    envelopeState.onFilter(EnvelopeFilters.All);
    envelopeState.onSearch("");
  }

  return {
    ...envelopeState,
    ...navigationState,
    ...sessionState,
    changeSection,
    clearToast: toast.clearToast,
    language,
    searchGlobal: dependencies.searchGlobal,
    showToast: toast.showToast,
    switchWorkspace,
    toast: toast.message,
  };
}
