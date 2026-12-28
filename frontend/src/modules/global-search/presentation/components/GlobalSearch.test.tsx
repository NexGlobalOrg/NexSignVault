import "@testing-library/jest-dom/vitest";

import { Button } from "@nex-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import type { GlobalSearchPort } from "@/modules/global-search/application/index.js";
import { GlobalSearch } from "@/modules/global-search/presentation/components/GlobalSearch.js";

afterEach(cleanup);

/**
 * Persisted envelope fixture used to verify explicit detail navigation.
 *
 * @remarks
 * The selected persisted result verifies that envelope detail opens explicitly.
 *
 */
const persistedEnvelope: EnvelopeListItem = {
  id: "NX-2025-084",
  title: "Services agreement",
  recipientEmail: "mariana.costa@example.test",
  status: "awaiting_signature",
  createdAt: "2025-01-08T10:00:00.000Z",
  updatedAt: "2025-01-08T10:48:00.000Z",
};

/**
 * Empty search response used to isolate local page matching cases.
 *
 * @remarks
 * Empty results isolate local-page matching and input-state test scenarios.
 *
 */
const emptyResponse = { items: [], total: 0, hasMore: false };

/**
 * Default-language label exposed by the global search loading state.
 *
 * @remarks
 * The application defaults to Brazilian Portuguese when no locale is selected.
 *
 */
const SEARCH_LOADING_LABEL = "Buscando envelopes do espaço de trabalho…";

/**
 * Describes the children accepted by the isolated query wrapper.
 *
 * @remarks
 * Testing Library mounts the feature inside this provider.
 *
 */
interface QueryProviderProps {
  /**
   * React tree rendered inside the query client provider.
   *
   * @remarks
   * The provider supplies the isolated React Query cache.
   *
   */
  readonly children: ReactNode;
}

/**
 * Default query used to retrieve the persisted envelope fixture.
 *
 * @remarks
 * Each render receives a fresh cache to isolate workspace-query behavior.
 *
 * @returns A React Query provider with an isolated client.
 *
 */
function createWrapper(): (properties: QueryProviderProps) => ReactNode {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  /**
   * Supplies the fresh query cache to the rendered search feature.
   *
   * @remarks
   * The wrapper prevents state leakage between independent test cases.
   *
   * @param properties - React children rendered inside the query provider.
   *
   * @param properties.children - Feature tree mounted under the query client.
   *
   * @returns The child tree wrapped by QueryClientProvider.
   *
   */
  return function QueryProvider(properties: QueryProviderProps) {
    return (
      <QueryClientProvider client={queryClient}>
        {properties.children}
      </QueryClientProvider>
    );
  };
}

/**
 * Describes required search dependency and optional application callbacks.
 *
 * @remarks
 * The helper renders the feature with representative real pages.
 *
 */
interface RenderGlobalSearchOptions {
  /**
   * Search port injected by the application composition root.
   *
   * @remarks
   * Tests replace network access with a deterministic function.
   *
   */
  readonly search: GlobalSearchPort["search"];
  /**
   * Callback for explicitly selected app-page results.
   *
   * @remarks
   * Defaults to a test spy when the scenario does not supply one.
   *
   */
  readonly onNavigatePage?: (destination: string) => void;
  /**
   * Callback for explicitly selected persisted envelopes.
   *
   * @remarks
   * Defaults to a test spy when the scenario does not supply one.
   *
   */
  readonly onOpenEnvelope?: (envelope: EnvelopeListItem) => void;
  /**
   * Whether the application shell enables the keyboard shortcut.
   *
   * @remarks
   * Tests can disable shortcuts to verify shell ownership.
   *
   */
  readonly keyboardShortcutsEnabled?: boolean;
}

/**
 * Delay used to keep the second request pending during stale-result checks.
 *
 * @remarks
 * The delay lets the test inspect existing results before replacement.
 *
 */
const PERSISTED_ENVELOPE_QUERY = "services";
/**
 * Query used to retrieve the persisted envelope fixture.
 *
 * @remarks
 * The search adapter returns the seeded persisted envelope for this phrase.
 *
 */
const SEARCH_RESPONSE_DELAY_MS = 500;
/**
 * Minimum query length shared with the canonical search constraints.
 *
 * @remarks
 * The UI does not issue requests until input reaches this threshold.
 *
 */
const MINIMUM_QUERY_LENGTH = 2;
/**
 * Number of calls expected after the second settled query is submitted.
 *
 * @remarks
 * The case confirms that the updated query replaces prior results.
 *
 */
const EXPECTED_SEARCH_CALL_COUNT = 2;
/**
 * Accessible label shared by scenarios that open global search.
 *
 * @remarks
 * The same trigger label is used for each scenario that opens the search.
 *
 */
const OPEN_GLOBAL_SEARCH_LABEL = "Open global search";
/**
 * Renders global search under an isolated query client.
 *
 * @remarks
 * The page catalog mirrors real, navigable application sections.
 *
 * @param options - Search port and optional selection callbacks.
 *
 * @param options.search - Search port injected by the composition root.
 *
 * @param options.onNavigatePage - Optional page-selection callback.
 *
 * @param options.onOpenEnvelope - Optional envelope-selection callback.
 *
 * @param options.keyboardShortcutsEnabled - Whether Control/Meta+K is enabled.
 *
 * @returns Testing Library render result for the search feature.
 *
 */
function renderGlobalSearch({
  search,
  onNavigatePage = vi.fn(),
  onOpenEnvelope = vi.fn(),
  keyboardShortcutsEnabled = true,
}: RenderGlobalSearchOptions) {
  return render(
    <GlobalSearch
      keyboardShortcutsEnabled={keyboardShortcutsEnabled}
      onNavigatePage={onNavigatePage}
      onOpenEnvelope={onOpenEnvelope}
      pages={[
        {
          id: "documents",
          title: "Documents",
          description: "Document library and files",
          value: "documents",
        },
        {
          id: "envelopes",
          title: "Envelopes",
          description: "Requests and signatures",
          value: "envelopes",
        },
      ]}
      renderTrigger={(triggerProps) => (
        <Button {...triggerProps}>{OPEN_GLOBAL_SEARCH_LABEL}</Button>
      )}
      search={search}
      workspaceId="workspace-a"
    />,
    { wrapper: createWrapper() },
  );
}

/**
 * Delays an empty result until the active request is cancelled or the timer ends.
 *
 * @remarks
 * The pending promise lets the test inspect UI before stale results can return.
 *
 * @param signal - Active request signal supplied by React Query.
 *
 * @returns A delayed valid empty search response.
 *
 */
function createDelayedSearchResponse(
  signal: AbortSignal,
): Promise<typeof emptyResponse> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve(emptyResponse);
    }, SEARCH_RESPONSE_DELAY_MS);

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
      },
      { once: true },
    );
  });
}

it("searches persisted envelopes and opens details without navigating the page", async () => {
  const user = userEvent.setup();
  const search = vi.fn<GlobalSearchPort["search"]>(() =>
    Promise.resolve({
      items: [persistedEnvelope],
      total: 1,
      hasMore: false,
    }),
  );
  const onNavigatePage = vi.fn();
  const onOpenEnvelope = vi.fn();
  renderGlobalSearch({ search, onNavigatePage, onOpenEnvelope });

  await user.click(
    screen.getByRole("button", { name: OPEN_GLOBAL_SEARCH_LABEL }),
  );
  const input = await screen.findByRole("combobox");
  await user.type(input, PERSISTED_ENVELOPE_QUERY);

  const option = await screen.findByRole("option", {
    name: /Services agreement/,
  });
  await user.click(option);

  expect(search).toHaveBeenCalledWith(
    { q: PERSISTED_ENVELOPE_QUERY, limit: 10 },
    expect.any(AbortSignal),
  );
  expect(onOpenEnvelope).toHaveBeenCalledWith(persistedEnvelope);
  expect(onNavigatePage).not.toHaveBeenCalled();
});

it("searches real page entries locally and navigates only on selection", async () => {
  const user = userEvent.setup();
  const search = vi.fn<GlobalSearchPort["search"]>(() =>
    Promise.resolve(emptyResponse),
  );
  const onNavigatePage = vi.fn();
  renderGlobalSearch({ search, onNavigatePage });

  await user.click(
    screen.getByRole("button", { name: OPEN_GLOBAL_SEARCH_LABEL }),
  );
  const input = await screen.findByRole("combobox");
  await user.type(input, "document");

  const pageOption = await screen.findByRole("option", {
    name: /^Documents/,
  });
  await user.click(pageOption);

  expect(onNavigatePage).toHaveBeenCalledWith("documents");
  expect(search).not.toHaveBeenCalled();
});

it("waits for the shared minimum query length before searching", async () => {
  const user = userEvent.setup();
  const search = vi.fn<GlobalSearchPort["search"]>(() =>
    Promise.resolve(emptyResponse),
  );
  renderGlobalSearch({ search });

  await user.click(
    screen.getByRole("button", { name: OPEN_GLOBAL_SEARCH_LABEL }),
  );
  const input = await screen.findByRole("combobox");
  await user.type(input, "d");

  expect(screen.getByRole("status")).toHaveTextContent(
    String(MINIMUM_QUERY_LENGTH),
  );
  expect(screen.queryByRole("option")).not.toBeInTheDocument();
  expect(search).not.toHaveBeenCalled();
});

it("shows non-actionable skeleton rows while preserving local page results", async () => {
  const user = userEvent.setup();
  let resolveSearch: ((response: typeof emptyResponse) => void) | undefined;
  const search = vi.fn<GlobalSearchPort["search"]>(
    () =>
      new Promise((resolve) => {
        resolveSearch = resolve;
      }),
  );
  renderGlobalSearch({ search });

  await user.click(
    screen.getByRole("button", { name: OPEN_GLOBAL_SEARCH_LABEL }),
  );
  const input = await screen.findByRole("combobox");
  await user.type(input, "document");

  await waitFor(() => {
    expect(search).toHaveBeenCalledOnce();
  });
  expect(screen.getByRole("status")).toHaveTextContent(SEARCH_LOADING_LABEL);
  expect(
    screen.getByRole("region", {
      name: SEARCH_LOADING_LABEL,
    }),
  ).toHaveAttribute("aria-busy", "true");
  expect(
    screen.getByRole("option", { name: /^Documents/ }),
  ).toBeInTheDocument();
  const settleSearch = resolveSearch;
  const hasDeferredSearchResult = settleSearch !== undefined;
  if (!hasDeferredSearchResult) {
    throw new Error("The deferred workspace search was not initialized.");
  }
  settleSearch(emptyResponse);
});

it("opens with Control+K and ignores the shortcut in unrelated editable controls", async () => {
  const search = vi.fn<GlobalSearchPort["search"]>(() =>
    Promise.resolve(emptyResponse),
  );
  renderGlobalSearch({ search });
  const externalDialog = document.createElement("section");
  externalDialog.setAttribute("aria-label", "External dialog");
  externalDialog.setAttribute("role", "dialog");
  const externalInput = document.createElement("input");
  externalDialog.append(externalInput);
  document.body.append(externalDialog);

  try {
    fireEvent.keyDown(externalInput, {
      bubbles: true,
      ctrlKey: true,
      key: "k",
    });
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
    expect(await screen.findByRole("combobox")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("combobox")).toHaveFocus();
    });
    expect(search).not.toHaveBeenCalled();
  } finally {
    externalDialog.remove();
  }
});

it("opens with Meta+K on macOS", async () => {
  const search = vi.fn<GlobalSearchPort["search"]>(() =>
    Promise.resolve(emptyResponse),
  );
  renderGlobalSearch({ search });

  fireEvent.keyDown(window, { metaKey: true, key: "k" });

  expect(await screen.findByRole("combobox")).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByRole("combobox")).toHaveFocus();
  });
  expect(search).not.toHaveBeenCalled();
});

it("hides prior query results immediately while a new query is debouncing", async () => {
  const user = userEvent.setup();
  const search = vi.fn<GlobalSearchPort["search"]>((query, signal) => {
    const isInitialQuery = query.q === PERSISTED_ENVELOPE_QUERY;

    if (isInitialQuery) {
      return Promise.resolve({
        items: [persistedEnvelope],
        total: 1,
        hasMore: false,
      });
    }

    return createDelayedSearchResponse(signal);
  });
  renderGlobalSearch({ search });

  await user.click(
    screen.getByRole("button", { name: OPEN_GLOBAL_SEARCH_LABEL }),
  );
  const input = await screen.findByRole("combobox");
  await user.type(input, PERSISTED_ENVELOPE_QUERY);
  expect(
    await screen.findByRole("option", { name: /Services agreement/ }),
  ).toBeInTheDocument();

  await user.clear(input);
  await user.type(input, "contract");
  await waitFor(() => {
    expect(search).toHaveBeenCalledTimes(EXPECTED_SEARCH_CALL_COUNT);
  });
  expect(
    screen.queryByRole("option", { name: /Services agreement/ }),
  ).not.toBeInTheDocument();
});
