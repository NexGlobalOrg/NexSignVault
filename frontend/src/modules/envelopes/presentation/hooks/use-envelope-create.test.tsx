import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { AppDependencies } from "@/app/contracts/app-dependencies.js";
import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import { envelopeQueryKeys } from "@/modules/envelopes/application/index.js";
import type {
  EnvelopeCreateCommand,
  EnvelopeCreationResult,
} from "@/modules/envelopes/application/index.js";
import { useEnvelopeCreate } from "@/modules/envelopes/presentation/hooks/use-envelope-create.js";
import { EnvelopeFilters } from "@/modules/envelopes/presentation/index.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

import type { ReactNode } from "react";

afterEach(cleanup);

/**
 * Workspace used as the list-cache invalidation scope.
 *
 * @remarks
 * Successful creation must invalidate only this workspace's collection.
 *
 */
const WORKSPACE_ID = "workspace-a";
/**
 * Localized text returned by the translation test double.
 *
 * @remarks
 * The callback must present this value after a successful creation.
 *
 */
const SUCCESS_TOAST = "Draft created";
/**
 * Valid create command shared by success and failure scenarios.
 *
 * @remarks
 * The same validated command is passed through both mutation outcomes.
 *
 */
const request: EnvelopeCreateCommand = {
  title: "Services agreement",
  recipientEmail: "mariana.costa@example.test",
};

/**
 * Creates an isolated React Query client for mutation tests.
 *
 * @returns A client and wrapper for hook rendering.
 *
 * @remarks
 * Mutations avoid retries and queries have a short-lived isolated cache.
 *
 */
function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { gcTime: 0 } },
  });
  /**
   * Renders the hook beneath the isolated mutation cache.
   *
   * @param root0 - The provider's child props.
   *
   * @param root0.children - Hook test tree rendered in the client context.
   *
   * @returns Provider containing the rendered hook tree.
   *
   * @remarks
   * This wrapper gives React Query a fresh client for each scenario.
   *
   */
  const queryProvider = ({
    children,
  }: {
    /**
     * Child hook tree rendered inside the query client.
     *
     * @remarks
     * The provider makes query-client access available to the hook.
     *
     */
    readonly children: ReactNode;
  }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

  return {
    client,
    wrapper: queryProvider,
  };
}

/**
 * Creates spies for all app-owned post-creation actions.
 *
 * @returns Callback fakes for filter, search, navigation, and feedback.
 *
 * @remarks
 * The hook must invoke these actions only after confirmed creation.
 *
 */
function createCallbacks() {
  return {
    onFilter: vi.fn(),
    onSearch: vi.fn(),
    setSection: vi.fn(),
    showToast: vi.fn(),
    t: vi.fn<NexSignVaultTranslate>(() => SUCCESS_TOAST),
  };
}

/**
 * Submits the shared command while React flushes the hook's asynchronous updates.
 *
 * @remarks
 * Running the mutation inside `act` ensures cache and callback effects settle
 * before the test checks the returned outcome.
 *
 * @param createEnvelope - Hook action rendered by the test.
 *
 * @returns The normalized result observed by the caller.
 *
 */
async function submitEnvelopeCreate(
  createEnvelope: (
    command: EnvelopeCreateCommand,
  ) => Promise<EnvelopeCreationResult>,
): Promise<EnvelopeCreationResult> {
  let response: EnvelopeCreationResult | undefined;

  await act(async () => {
    response = await createEnvelope(request);
  });

  const resolvedResponse = response;
  const didNotReceiveResult = resolvedResponse === undefined;

  if (didNotReceiveResult) {
    throw new Error("Envelope creation did not return a result.");
  }

  return resolvedResponse;
}

/**
 * Verifies only the app-owned effects associated with the mutation outcome.
 *
 * @remarks
 * Cache invalidation is asserted by each scenario because its expected query key
 * is specific to the workspace spy created by that scenario.
 *
 * @param callbacks - Spies observing filter, search, navigation, and feedback.
 *
 * @param creationSucceeded - Whether the API confirmed creation.
 *
 * @param assertCacheEffect - Scenario-specific cache invalidation assertion.
 *
 * @returns No value; failed expectations are reported by Vitest.
 *
 */
function expectCreationSideEffects(
  callbacks: ReturnType<typeof createCallbacks>,
  creationSucceeded: boolean,
  assertCacheEffect: () => void,
): void {
  assertCacheEffect();

  if (creationSucceeded) {
    expect(callbacks.onFilter).toHaveBeenCalledWith(EnvelopeFilters.All);
    expect(callbacks.onSearch).toHaveBeenCalledWith("");
    expect(callbacks.setSection.mock.calls).toHaveLength(1);
    expect(callbacks.showToast).toHaveBeenCalledWith(SUCCESS_TOAST);
    expect(callbacks.t).toHaveBeenCalledWith("common:toast.createDraftSuccess");
    return;
  }

  expect(callbacks.onFilter).not.toHaveBeenCalled();
  expect(callbacks.onSearch).not.toHaveBeenCalled();
  expect(callbacks.setSection.mock.calls).toHaveLength(0);
  expect(callbacks.showToast).not.toHaveBeenCalled();
  expect(callbacks.t).not.toHaveBeenCalled();
}

/**
 * Renders the hook with isolated dependencies and observable side effects.
 *
 * @remarks
 * Each scenario receives its own query client so cache behavior cannot leak
 * between the success and failure cases.
 *
 * @param dependencies - API boundary used by the hook's mutation.
 *
 * @returns The action, callback spies, and cache invalidation spy for assertions.
 *
 */
function renderEnvelopeCreateHook(dependencies: AppDependencies) {
  const callbacks = createCallbacks();
  const { client, wrapper } = createWrapper();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const { result } = renderHook(
    () => useEnvelopeCreate(dependencies, WORKSPACE_ID, callbacks),
    { wrapper },
  );

  return {
    callbacks,
    createEnvelope: result.current,
    invalidate,
  };
}

it("invalidates workspace lists and resets UI only after success", async () => {
  const created = {
    success: true as const,
    data: {
      id: "NX-2025-084",
      title: request.title,
      recipientEmail: request.recipientEmail,
      status: "draft" as const,
      createdAt: "2025-01-08T10:00:00.000Z",
    },
  };
  const dependencies = {
    createEnvelope: vi.fn().mockResolvedValue(created),
  } as unknown as AppDependencies;
  const { callbacks, createEnvelope, invalidate } =
    renderEnvelopeCreateHook(dependencies);

  const response = await submitEnvelopeCreate(createEnvelope);

  expect(response).toEqual(created);
  expectCreationSideEffects(callbacks, response.success, () => {
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: envelopeQueryKeys.workspace(WORKSPACE_ID),
    });
  });
});

it("leaves list and navigation state untouched when creation fails", async () => {
  const failure: EnvelopeCreationResult = {
    success: false,
    error: { errorCode: frontendErrorCodes.networkError, fieldErrors: [] },
  };
  const dependencies = {
    createEnvelope: vi.fn().mockResolvedValue(failure),
  } as unknown as AppDependencies;
  const { callbacks, createEnvelope, invalidate } =
    renderEnvelopeCreateHook(dependencies);

  const response = await submitEnvelopeCreate(createEnvelope);

  expect(response).toEqual(failure);
  expectCreationSideEffects(callbacks, response.success, () => {
    expect(invalidate).not.toHaveBeenCalled();
  });
});
