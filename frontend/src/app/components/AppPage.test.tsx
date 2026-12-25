import { Button } from "@nex-ui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { envelopeListConstraints } from "@nexsignvault/contracts";

import { AppPage } from "@/app/components/AppPage.js";
import { AppSections } from "@/app/navigation.js";
import type * as envelopePresentation from "@/modules/envelopes/presentation/index.js";
import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Accessible label rendered by the mocked dashboard page.
 *
 * @remarks
 * The test uses this public accessible name to activate the create action.
 *
 */
const DASHBOARD_LABEL = "dashboard page";
/**
 * Increment used to exercise the listing page callback.
 *
 * @remarks
 * The mocked control requests exactly the following page.
 *
 */
const PAGE_INCREMENT = 1;
/**
 * Current page passed to the listing-page scenario.
 *
 * @remarks
 * The pagination callback is asserted against its one-based successor.
 *
 */
const CURRENT_PAGE = 3;

vi.mock("@/modules/dashboard/presentation/index.js", () => {
  /**
   * Renders the dashboard's create action for callback verification.
   *
   * @param properties - Dashboard props consumed by the application selector.
   *
   * @param properties.onNew - Callback delegated to the rendered action.
   *
   * @param properties.onFilter - Callback for a selected metric filter.
   *
   * @returns The mock dashboard action.
   *
   * @remarks
   * The mock isolates the application selector from dashboard presentation.
   *
   */
  function mockDashboard({
    onNew,
    onFilter,
  }: {
    /**
     * Callback delegated to the create action.
     *
     * @remarks
     * The app page must forward this action to its selected dashboard.
     *
     */
    readonly onNew: () => void;
    /**
     * Requests the envelope filter represented by a dashboard metric.
     *
     * @remarks
     * The app page must coordinate navigation before applying this filter.
     *
     */
    readonly onFilter: (filter: EnvelopeFilter) => void;
  }) {
    return (
      <>
        <Button onClick={onNew}>{DASHBOARD_LABEL}</Button>
        <Button
          onClick={() => {
            onFilter(EnvelopeDisplayStatuses.Draft);
          }}
        >
          dashboard draft
        </Button>
      </>
    );
  }

  return {
    ["Dashboard"]: mockDashboard,
    ["SecondaryPage"]: mockSecondaryPage,
  };
});

vi.mock("@/modules/envelopes/presentation/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof envelopePresentation>();

  return { ...actual, ["EnvelopePage"]: mockEnvelopePage };
});

/**
 * Renders the back action for a secondary section.
 *
 * @param properties - Secondary-page state forwarded by the application.
 *
 * @param properties.onBack - Callback expected to navigate to overview.
 *
 * @param properties.section - Currently selected secondary section.
 *
 * @returns The mock secondary-page action.
 *
 * @remarks
 * The action verifies the app's secondary-page back-navigation destination.
 *
 */
function mockSecondaryPage({
  onBack,
  section,
}: {
  /**
   * Callback expected to navigate to overview.
   *
   * @remarks
   * Secondary pages return to the overview section.
   *
   */
  readonly onBack: () => void;
  /**
   * Currently selected secondary section.
   *
   * @remarks
   * The application selector forwards the active secondary route.
   *
   */
  readonly section: string;
}) {
  return <Button onClick={onBack}>{section} secondary page</Button>;
}

/**
 * Renders an action that requests the following server page.
 *
 * @param properties - Listing-page pagination values.
 *
 * @param properties.onPageChange - Callback requesting a one-based page.
 *
 * @param properties.page - Current page displayed by the listing.
 *
 * @returns The mock pagination action.
 *
 * @remarks
 * The app wrapper should pass page state and callback through unchanged.
 *
 */
function mockEnvelopePage({
  onPageChange,
  page,
}: {
  /**
   * Callback requesting a one-based page.
   *
   * @remarks
   * The listing requests the next server page when activated.
   *
   */
  readonly onPageChange: (page: number) => void;
  /**
   * Current page displayed by the listing.
   *
   * @remarks
   * The mock uses this value to compute the next page.
   *
   */
  readonly page: number;
}) {
  return (
    <Button
      onClick={() => {
        onPageChange(page + PAGE_INCREMENT);
      }}
    >
      envelope page {page}
    </Button>
  );
}

afterEach(cleanup);

/**
 * Complete neutral state passed through the app page selector.
 *
 * @remarks
 * Individual cases override only the section and callback under test.
 *
 */
const baseProps: Parameters<typeof AppPage>[0] = {
  section: AppSections.Overview,
  attention: {
    hasEnvelopeData: true,
    hasEnvelopeDataError: false,
    isEnvelopeDataLoading: false,
    totalItems: 0,
    urgent: [],
  },
  envelopes: [],
  isPending: false,
  isFetching: false,
  hasEnvelopeData: true,
  isSearchPending: false,
  isQueryError: false,
  page: 1,
  totalItems: 0,
  pendingCount: 0,
  completedCount: 0,
  draftCount: 0,
  search: "",
  activeFilter: EnvelopeFilters.All,
  appliedStatuses: [],
  onNew: vi.fn(),
  onOpen: vi.fn(),
  onNavigate: vi.fn(),
  onSearch: vi.fn(),
  onFilter: vi.fn(),
  onApplyStatusFilters: vi.fn(),
  onPageChange: vi.fn(),
  pageSize: 25,
  pageSizeOptions: envelopeListConstraints.pageSizeOptions,
  onPageSizeChange: vi.fn(),
  sort: { key: "updatedAt", direction: "desc" },
  onSortChange: vi.fn(),
  onToast: vi.fn(),
};

it("navigates before applying a dashboard metric filter", () => {
  const calls: string[] = [];
  const onNavigate = vi.fn((section: string) => {
    calls.push(`navigate:${section}`);
  });
  const onFilter = vi.fn((filter: EnvelopeFilter) => {
    calls.push(`filter:${filter}`);
  });

  render(
    <AppPage {...baseProps} onFilter={onFilter} onNavigate={onNavigate} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "dashboard draft" }));

  expect(calls).toEqual([
    `navigate:${AppSections.Envelopes}`,
    `filter:${EnvelopeDisplayStatuses.Draft}`,
  ]);
});

describe("AppPage", () => {
  it("selects dedicated overview and envelope pages", () => {
    const onNew = vi.fn();
    const { rerender } = render(<AppPage {...baseProps} onNew={onNew} />);

    fireEvent.click(screen.getByRole("button", { name: DASHBOARD_LABEL }));
    expect(onNew).toHaveBeenCalledOnce();

    const onPageChange = vi.fn();
    rerender(
      <AppPage
        {...baseProps}
        onPageChange={onPageChange}
        page={CURRENT_PAGE}
        section={AppSections.Envelopes}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: `envelope page ${CURRENT_PAGE}` }),
    );
    expect(onPageChange).toHaveBeenCalledWith(CURRENT_PAGE + PAGE_INCREMENT);
  });

  it("routes secondary-page back navigation to the overview", () => {
    const onNavigate = vi.fn();

    render(
      <AppPage
        {...baseProps}
        onNavigate={onNavigate}
        section={AppSections.Contacts}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "contacts secondary page" }),
    );
    expect(onNavigate).toHaveBeenCalledWith(AppSections.Overview);
  });
});
