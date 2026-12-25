import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { globalSearchConstraints } from "@nexsignvault/contracts";

import { useGlobalSearchController } from "@/modules/global-search/presentation/hooks/use-global-search-controller.js";
import { useGlobalSearchInput } from "@/modules/global-search/presentation/hooks/use-global-search-input.js";
import { useGlobalSearchQuery } from "@/modules/global-search/presentation/hooks/use-global-search-query.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en-US",
    t: (key: string) => key,
  }),
}));

vi.mock(
  "@/modules/global-search/presentation/hooks/use-global-search-input.js",
  () => ({
    useGlobalSearchInput: vi.fn(),
  }),
);

vi.mock(
  "@/modules/global-search/presentation/hooks/use-global-search-query.js",
  () => ({
    useGlobalSearchQuery: vi.fn(),
  }),
);

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

/**
 * Shell-owned inputs supplied to each isolated controller scenario.
 *
 * @remarks
 * The one real page verifies the controller's local-result projection.
 *
 */
const props = {
  workspaceId: "workspace-a",
  search: vi.fn(),
  pages: [
    {
      id: "documents",
      title: "Documents",
      description: "Document library",
      value: "documents",
    },
  ],
  onNavigatePage: vi.fn(),
  onOpenEnvelope: vi.fn(),
  keyboardShortcutsEnabled: true,
  renderTrigger: vi.fn(),
};

it("enables server search for settled queries and builds matching page groups", () => {
  const input = {
    debouncedQuery: "documents",
    handleOpenChange: vi.fn(),
    hasMinimumLength: true,
    isOpen: true,
    isQuerySettled: true,
    normalizedQuery: "documents",
    query: "documents",
    setQuery: vi.fn(),
  } satisfies ReturnType<typeof useGlobalSearchInput>;
  const retry = vi.fn();
  vi.mocked(useGlobalSearchInput).mockReturnValue(input);
  vi.mocked(useGlobalSearchQuery).mockReturnValue({
    data: undefined,
    errorCode: undefined,
    isError: false,
    isFetching: false,
    isRetrying: false,
    retry,
  });

  const { result } = renderHook(() => useGlobalSearchController(props));

  expect(useGlobalSearchQuery).toHaveBeenCalledWith({
    enabled: true,
    query: {
      q: "documents",
      limit: globalSearchConstraints.defaultResultLimit,
    },
    search: props.search,
    workspaceId: props.workspaceId,
  });
  expect(result.current.groups).toEqual([
    {
      id: "global-search-pages",
      label: "search:groups.pages",
      items: [
        expect.objectContaining({
          id: "page-documents",
          label: "Documents",
          value: { type: "page", destination: "documents" },
        }),
      ],
    },
  ]);
  expect(result.current.status).toBe("empty");
  expect(result.current.statusMessage).toBe("search:status.noEnvelopeMatches");
  expect(result.current.onRetry).toBe(retry);
});

it("disables remote search and page matching below the shared minimum length", () => {
  vi.mocked(useGlobalSearchInput).mockReturnValue({
    debouncedQuery: "d",
    handleOpenChange: vi.fn(),
    hasMinimumLength: false,
    isOpen: true,
    isQuerySettled: true,
    normalizedQuery: "d",
    query: "d",
    setQuery: vi.fn(),
  });
  vi.mocked(useGlobalSearchQuery).mockReturnValue({
    data: {
      items: [],
      total: 0,
      hasMore: false,
    },
    errorCode: undefined,
    isError: false,
    isFetching: false,
    isRetrying: false,
    retry: vi.fn(),
  });

  const { result } = renderHook(() => useGlobalSearchController(props));

  expect(useGlobalSearchQuery).toHaveBeenCalledWith(
    expect.objectContaining({
      enabled: false,
      query: {
        q: "d",
        limit: globalSearchConstraints.defaultResultLimit,
      },
    }),
  );
  expect(result.current.groups).toEqual([]);
  expect(result.current.status).toBe("idle");
  expect(result.current.statusMessage).toBe("search:status.minimumLength");
});
