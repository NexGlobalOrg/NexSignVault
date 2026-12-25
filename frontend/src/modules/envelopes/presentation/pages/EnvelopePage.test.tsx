import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { envelopeListConstraints } from "@nexsignvault/contracts";

import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
  type Envelope,
} from "@/modules/envelopes/presentation/models/envelope.js";
import { EnvelopePage } from "@/modules/envelopes/presentation/pages/EnvelopePage.js";

/**
 * Representative envelope used to verify cached table content.
 *
 * @remarks
 * Its stable identity lets the page test confirm cached rows remain visible.
 *
 */
const CACHED_ENVELOPE_TITLE = "Acordo de prestação de serviços";
/**
 * Additional previous-page title that must not appear under a new query.
 *
 * @remarks
 * The placeholder test verifies that retained geometry contains no old data.
 *
 */
const SECOND_ENVELOPE_TITLE = "Segundo documento";
/**
 * Identifies decorative pagination geometry while server totals are unknown.
 *
 * @remarks
 * Loading tests verify that it cannot be used as pagination controls.
 *
 */
const PAGINATION_PLACEHOLDER_SELECTOR = ".pagination-placeholder";
/**
 * Accessible label for the persistent pagination focus destination.
 *
 * @remarks
 * Pagination and page-size controls transfer focus here while results load.
 *
 */
const PAGINATION_GROUP_LABEL = "Paginação de envelopes";
/**
 * Accessible announcement for unresolved envelope rows.
 *
 * @remarks
 * It is the only progress announcement when the result region is pending.
 *
 */
const LOADING_ENVELOPES_LABEL = "Carregando envelopes…";
/**
 * Accessible announcement for a search that keeps validated rows visible.
 *
 * @remarks
 * It is omitted while the table already announces its own loading state.
 *
 */
const SEARCHING_ENVELOPES_LABEL = "Buscando envelopes…";
/**
 * Page requested by the next-page action in focus-transfer tests.
 *
 * @remarks
 * The sample collection has enough records for this page to be available.
 *
 */
const SECOND_PAGE = 2;
/**
 * Placeholder count used before any nonempty result is available.
 *
 * @remarks
 * A settled empty query restores this estimate for the next request.
 *
 */
const INITIAL_LOADING_ROW_COUNT = 4;
/**
 * Translated no-results heading for an empty envelope collection.
 *
 * @remarks
 * It is also asserted absent while the collection has not loaded.
 *
 */
const EMPTY_COLLECTION_TITLE = "Nada por aqui ainda";
/**
 * Translated no-results heading for an active search.
 *
 * @remarks
 * It is asserted only when the query returned no envelopes.
 *
 */
const EMPTY_SEARCH_TITLE = "Nenhum resultado encontrado";
/**
 * Translated hint inviting the user to create an initial envelope.
 *
 * @remarks
 * The page shows it only when no search query is active.
 *
 */
const EMPTY_COLLECTION_HINT =
  "Crie um envelope para iniciar uma nova solicitação.";
/**
 * Translated hint inviting the user to adjust an empty search.
 *
 * @remarks
 * The page shows it only when an active query has no matches.
 *
 */
const EMPTY_SEARCH_HINT = "Tente buscar por outro nome ou número de envelope.";
/**
 * Translated summary for an empty collection with server data.
 *
 * @remarks
 * An unavailable collection omits this summary rather than reporting zero.
 *
 */
const EMPTY_COLLECTION_SUMMARY = "0 envelopes encontrados";

/**
 * Cached envelope shown to verify the retained-data page state.
 *
 * @remarks
 * Its stable identity lets tests assert that a background refresh preserves it.
 *
 */
const CACHED_ENVELOPE: Envelope = {
  id: "NX-2025-084",
  initials: "MC",
  recipient: "Mariana Costa",
  status: EnvelopeDisplayStatuses.AwaitingSignature,
  title: CACHED_ENVELOPE_TITLE,
  updatedAt: "Há 12 min",
};

/**
 * Stable page callbacks and query defaults for loading-state tests.
 *
 * @remarks
 * Each callback is a spy so tests can extend the setup with interactions.
 *
 */
const BASE_PAGE_PROPS: Parameters<typeof EnvelopePage>[0] = {
  envelopes: [],
  filter: EnvelopeFilters.All,
  hasData: false,
  isFetching: false,
  isPending: false,
  isSearchPending: false,
  statuses: [],
  onApplyStatusFilters: vi.fn(),
  onFilter: vi.fn(),
  onNew: vi.fn(),
  onOpen: vi.fn(),
  onPageChange: vi.fn(),
  onPageSizeChange: vi.fn(),
  onSortChange: vi.fn(),
  onSearch: vi.fn(),
  page: 1,
  pageSize: 25,
  pageSizeOptions: envelopeListConstraints.pageSizeOptions,
  sort: { key: "updatedAt", direction: "desc" },
  search: "",
  totalItems: 0,
};

afterEach(cleanup);

it("reserves inert pagination and avoids empty feedback while loading", () => {
  const { container, rerender } = render(
    <EnvelopePage {...BASE_PAGE_PROPS} isPending />,
  );

  expect(
    screen.getByRole("region", { name: LOADING_ENVELOPES_LABEL }),
  ).toBeTruthy();
  expect(screen.queryByText(EMPTY_COLLECTION_TITLE)).toBeNull();
  expect(screen.queryByText(EMPTY_COLLECTION_SUMMARY)).toBeNull();
  const paginationPlaceholder = container.querySelector(
    PAGINATION_PLACEHOLDER_SELECTOR,
  );
  expect(paginationPlaceholder).toHaveAttribute("aria-hidden", "true");
  expect(paginationPlaceholder?.querySelector("button")).toBeNull();

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} hasData />);
  expect(paginationPlaceholder).not.toBeInTheDocument();
  expect(screen.getByRole("navigation")).toBeInTheDocument();
});

it("announces search loading once while the result region is pending", () => {
  const { rerender } = render(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      isPending
      isSearchPending
      search="agreement"
    />,
  );

  expect(screen.getAllByRole("status")).toHaveLength(1);
  expect(screen.getByRole("status")).toHaveTextContent(LOADING_ENVELOPES_LABEL);
  expect(
    screen.queryByRole("status", { name: SEARCHING_ENVELOPES_LABEL }),
  ).toBeNull();

  rerender(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      envelopes={[CACHED_ENVELOPE]}
      hasData
      isFetching
      isSearchPending
      search="agreement"
      totalItems={1}
    />,
  );

  expect(
    screen.getByRole("status", { name: SEARCHING_ENVELOPES_LABEL }),
  ).toBeInTheDocument();
  expect(screen.getByText(CACHED_ENVELOPE_TITLE)).toBeInTheDocument();
});

it("keeps focus in the pagination region when its controls are replaced", () => {
  const { rerender } = render(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      envelopes={[CACHED_ENVELOPE]}
      hasData
      totalItems={50}
    />,
  );
  const nextPage = screen.getByRole("button", { name: "Próxima página" });
  nextPage.focus();
  expect(nextPage).toHaveFocus();
  fireEvent.click(nextPage);
  expect(BASE_PAGE_PROPS.onPageChange).toHaveBeenLastCalledWith(SECOND_PAGE);

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} isPending />);
  const paginationGroup = screen.getByRole("group", {
    name: PAGINATION_GROUP_LABEL,
  });
  expect(paginationGroup).toHaveFocus();
  expect(screen.queryByRole("navigation")).toBeNull();

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} />);
  expect(paginationGroup).toHaveFocus();
  expect(screen.queryByRole("navigation")).toBeNull();

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} hasData />);
  expect(paginationGroup).toHaveFocus();
});

it("keeps a focused page-size selector from dropping focus when results reload", () => {
  const { rerender } = render(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      envelopes={[CACHED_ENVELOPE]}
      hasData
      totalItems={50}
    />,
  );
  const pageSize = screen.getByRole("combobox", { name: /Linhas por página/ });
  pageSize.focus();
  expect(pageSize).toHaveFocus();

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} isPending pageSize={50} />);
  expect(
    screen.getByRole("group", { name: PAGINATION_GROUP_LABEL }),
  ).toHaveFocus();
});

it("does not move focus from table controls when pagination is replaced", () => {
  const { container, rerender } = render(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      envelopes={[CACHED_ENVELOPE]}
      hasData
      totalItems={50}
    />,
  );
  const sortButton = container.querySelector<HTMLButtonElement>("thead button");
  expect(sortButton).not.toBeNull();
  sortButton?.focus();
  expect(sortButton).toHaveFocus();

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} isPending />);
  expect(sortButton).toHaveFocus();
});

it("renders cached envelope rows when query data exists", () => {
  render(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      envelopes={[CACHED_ENVELOPE]}
      hasData
      totalItems={1}
    />,
  );

  expect(screen.getByText(CACHED_ENVELOPE_TITLE)).toBeTruthy();
  expect(screen.getByText("1 envelope encontrado")).toBeTruthy();
});

it("reserves the previous row count without showing old results for a new query", () => {
  const envelopes = [
    CACHED_ENVELOPE,
    { ...CACHED_ENVELOPE, id: "NX-2025-085", title: SECOND_ENVELOPE_TITLE },
  ];
  const { container, rerender } = render(
    <EnvelopePage
      {...BASE_PAGE_PROPS}
      envelopes={envelopes}
      hasData
      totalItems={envelopes.length}
    />,
  );

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} isPending />);

  expect(container.querySelectorAll("tbody tr")).toHaveLength(envelopes.length);
  expect(screen.queryByText(CACHED_ENVELOPE_TITLE)).toBeNull();
  expect(screen.queryByText(SECOND_ENVELOPE_TITLE)).toBeNull();
  expect(container.querySelector("tbody button")).toBeNull();
  expect(
    container.querySelector(PAGINATION_PLACEHOLDER_SELECTOR),
  ).toBeInTheDocument();

  rerender(<EnvelopePage {...BASE_PAGE_PROPS} hasData />);
  rerender(<EnvelopePage {...BASE_PAGE_PROPS} isPending />);
  expect(container.querySelectorAll("tbody tr")).toHaveLength(
    INITIAL_LOADING_ROW_COUNT,
  );
});

it("omits summary and empty-state feedback when no server data exists", () => {
  render(<EnvelopePage {...BASE_PAGE_PROPS} />);

  expect(screen.queryByText(EMPTY_COLLECTION_SUMMARY)).toBeNull();
  expect(screen.queryByText(EMPTY_COLLECTION_TITLE)).toBeNull();
  expect(screen.queryByText(EMPTY_SEARCH_TITLE)).toBeNull();
});

it("distinguishes an empty collection from an empty search result", () => {
  const { rerender } = render(<EnvelopePage {...BASE_PAGE_PROPS} hasData />);

  expect(screen.getByText(EMPTY_COLLECTION_TITLE)).toBeTruthy();
  expect(screen.getByText(EMPTY_COLLECTION_TITLE).parentElement).toHaveClass(
    "nexMotionReveal",
  );
  expect(screen.getByText(EMPTY_COLLECTION_HINT)).toBeTruthy();

  rerender(
    <EnvelopePage {...BASE_PAGE_PROPS} hasData search="missing envelope" />,
  );
  expect(screen.getByText(EMPTY_SEARCH_TITLE)).toBeTruthy();
  expect(screen.getByText(EMPTY_SEARCH_HINT)).toBeTruthy();
});
