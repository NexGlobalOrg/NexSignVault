import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppSections } from "@/app/navigation.js";
import { Dashboard } from "@/modules/dashboard/presentation/pages/Dashboard.js";
import {
  EnvelopeDisplayStatuses,
  type Envelope,
} from "@/modules/envelopes/presentation/index.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
  }),
}));

/**
 * Stable title used by the awaiting-signature fixture.
 *
 * @remarks
 * It identifies the same envelope in recent and attention panels.
 *
 */
const AWAITING_ENVELOPE_TITLE = "Consulting agreement";
/**
 * Stable identifier used by the awaiting-signature fixture.
 *
 * @remarks
 * It lets the test target the corresponding recent-envelope action.
 *
 */
const AWAITING_ENVELOPE_ID = "NX-101";
/**
 * Status text shown for the awaiting-signature fixture.
 *
 * @remarks
 * The mocked translation hook exposes its key as rendered text.
 *
 */
const AWAITING_STATUS_LABEL = "envelopes:envelope.status.awaiting_signature";
/**
 * Stable title used by the completed-envelope fixture.
 *
 * @remarks
 * It distinguishes a non-urgent item from the active item.
 *
 */
const COMPLETED_ENVELOPE_TITLE = "Completed agreement";
/**
 * Accessible label for attention placeholders during the first dashboard load.
 *
 * @remarks
 * The mocked translator exposes this key as the region's accessible name.
 *
 */
const LOADING_ATTENTION_LABEL = "dashboard:loadingAttention";
/**
 * Accessible heading naming the dashboard's attention panel.
 *
 * @remarks
 * Tests use it to scope assertions to this panel rather than the recent table.
 *
 */
const ATTENTION_PANEL_TITLE = "dashboard:attentionTitle";
/**
 * Error raised when a dashboard test cannot locate the attention section.
 *
 * @remarks
 * Sharing the message keeps the panel-heading guard consistent across cases.
 *
 */
const ATTENTION_PANEL_MISSING_ERROR =
  "The attention heading should belong to its panel.";
/**
 * Accessible label for envelope table placeholders during the first load.
 *
 * @remarks
 * The mocked translator exposes this key as the region's accessible name.
 *
 */
const LOADING_ENVELOPES_LABEL = "common:app.loadingEnvelopes";
/**
 * Translation key for a successfully loaded empty envelope collection.
 *
 * @remarks
 * The mocked translator exposes the key as the rendered dashboard copy.
 *
 */
const DASHBOARD_EMPTY_TITLE = "dashboard:emptyTitle";
/**
 * Translation key for the dashboard's successful empty attention state.
 *
 * @remarks
 * The mocked translator exposes the key as rendered text.
 *
 */
const DASHBOARD_ALL_CLEAR_TITLE = "dashboard:allClearTitle";
/**
 * Number of creation controls exercised on the dashboard.
 *
 * @remarks
 * The page heading exposes the single primary creation action.
 *
 */
const CREATION_CONTROL_COUNT = 1;

/**
 * Representative awaiting-signature envelope displayed by the dashboard.
 *
 * @remarks
 * Its stable identity supports recent-row and attention-item assertions.
 *
 */
const AWAITING_ENVELOPE: Envelope = {
  id: AWAITING_ENVELOPE_ID,
  initials: "AM",
  recipient: "Alex Morgan",
  status: EnvelopeDisplayStatuses.AwaitingSignature,
  title: AWAITING_ENVELOPE_TITLE,
  updatedAt: "Today",
};

/**
 * Completed envelope that should not appear in the attention list.
 *
 * @remarks
 * It verifies the dashboard's active-status selection.
 *
 */
const COMPLETED_ENVELOPE: Envelope = {
  id: "NX-102",
  initials: "JL",
  recipient: "Jordan Lee",
  status: EnvelopeDisplayStatuses.Completed,
  title: COMPLETED_ENVELOPE_TITLE,
  updatedAt: "Yesterday",
};

/**
 * Controlled dashboard props used by the page unit tests.
 *
 * @remarks
 * Callbacks are replaceable spies and the initial collection is empty.
 *
 */
const BASE_PROPS: Parameters<typeof Dashboard>[0] = {
  attention: {
    hasEnvelopeData: true,
    hasEnvelopeDataError: false,
    isEnvelopeDataFetching: false,
    isEnvelopeDataLoading: false,
    totalItems: 0,
    urgent: [],
  },
  completedCount: 1,
  draftCount: 0,
  envelopes: [],
  hasEnvelopeData: true,
  hasEnvelopeDataError: false,
  isEnvelopeDataFetching: false,
  isEnvelopeDataLoading: false,
  onFilter: vi.fn(),
  onNavigate: vi.fn(),
  onNew: vi.fn(),
  onOpen: vi.fn(),
  pendingCount: 1,
};

afterEach(cleanup);

it("renders real envelope activity instead of synthetic unavailable copy", () => {
  render(<Dashboard {...BASE_PROPS} envelopes={[AWAITING_ENVELOPE]} />);

  expect(screen.getAllByText(AWAITING_ENVELOPE_TITLE).length).toBeGreaterThan(
    0,
  );
  expect(
    screen.getAllByText(`${AWAITING_ENVELOPE.recipient} · Today`).length,
  ).toBeGreaterThan(0);
  expect(
    screen.queryByText("activity:unavailableTitle"),
  ).not.toBeInTheDocument();
});

it("renders a collection empty state when there is no recent activity", () => {
  render(<Dashboard {...BASE_PROPS} />);

  expect(screen.getAllByText(DASHBOARD_EMPTY_TITLE).length).toBeGreaterThan(0);
  expect(
    screen.getAllByText("dashboard:emptyDescription").length,
  ).toBeGreaterThan(0);
});

it("keeps empty messaging out of the page while envelope data is loading", () => {
  render(
    <Dashboard
      {...BASE_PROPS}
      envelopes={[]}
      hasEnvelopeData={false}
      isEnvelopeDataLoading
      attention={{
        ...BASE_PROPS.attention,
        hasEnvelopeData: false,
        isEnvelopeDataLoading: true,
      }}
    />,
  );

  expect(screen.queryByText(DASHBOARD_EMPTY_TITLE)).toBeNull();
  expect(screen.queryByText(DASHBOARD_ALL_CLEAR_TITLE)).toBeNull();
  expect(
    screen.getByRole("region", { name: "dashboard:metricsLabel" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("region", { name: LOADING_ATTENTION_LABEL }),
  ).toHaveAttribute("aria-busy", "true");
  expect(
    screen.getByRole("region", { name: LOADING_ENVELOPES_LABEL }),
  ).toHaveAttribute("aria-busy", "true");
});

it("does not present an unknown attention count as zero", () => {
  const { rerender } = render(
    <Dashboard
      {...BASE_PROPS}
      hasEnvelopeData={false}
      isEnvelopeDataLoading
      attention={{
        ...BASE_PROPS.attention,
        hasEnvelopeData: false,
        isEnvelopeDataLoading: true,
      }}
    />,
  );
  const attentionPanel = screen
    .getByRole("heading", { name: ATTENTION_PANEL_TITLE })
    .closest("section");
  if (attentionPanel === null) {
    throw new Error(ATTENTION_PANEL_MISSING_ERROR);
  }
  expect(within(attentionPanel).queryByText("0")).not.toBeInTheDocument();

  rerender(<Dashboard {...BASE_PROPS} />);
  expect(within(attentionPanel).getByText("0")).toBeInTheDocument();
  const emptyElements = screen.getAllByText(DASHBOARD_EMPTY_TITLE);
  const hasRevealEmptyState = emptyElements.some((element) => {
    const className = element.parentElement?.getAttribute("class") ?? "";
    const isRevealElement = className.includes("nexMotionReveal");
    return isRevealElement;
  });
  expect(hasRevealEmptyState).toBe(true);
  expect(
    within(attentionPanel).getByText(DASHBOARD_ALL_CLEAR_TITLE).parentElement,
  ).toHaveClass("nexMotionReveal");

  rerender(
    <Dashboard
      {...BASE_PROPS}
      hasEnvelopeData={false}
      attention={{
        ...BASE_PROPS.attention,
        hasEnvelopeData: false,
        hasEnvelopeDataError: true,
      }}
    />,
  );
  expect(within(attentionPanel).queryByText("0")).not.toBeInTheDocument();
  expect(within(attentionPanel).getByText("—")).toBeInTheDocument();
});

it("retains cached empty messaging when a background refresh fails", () => {
  render(
    <Dashboard
      {...BASE_PROPS}
      envelopes={[]}
      hasEnvelopeData
      attention={{ ...BASE_PROPS.attention, hasEnvelopeDataError: true }}
    />,
  );

  expect(screen.getAllByText(DASHBOARD_EMPTY_TITLE).length).toBeGreaterThan(0);
  expect(screen.getByText(DASHBOARD_ALL_CLEAR_TITLE)).toBeInTheDocument();
});

it("preserves cached dashboard values and attention rows during refresh", () => {
  render(
    <Dashboard
      {...BASE_PROPS}
      envelopes={[AWAITING_ENVELOPE]}
      hasEnvelopeData
      isEnvelopeDataLoading
      attention={{
        ...BASE_PROPS.attention,
        isEnvelopeDataLoading: true,
        totalItems: 1,
        urgent: [AWAITING_ENVELOPE],
      }}
    />,
  );

  expect(screen.getByText("1")).toBeInTheDocument();
  const attentionPanel = screen
    .getByRole("heading", { name: ATTENTION_PANEL_TITLE })
    .closest("section");
  expect(attentionPanel).not.toBeNull();
  if (attentionPanel === null) {
    throw new Error(ATTENTION_PANEL_MISSING_ERROR);
  }
  expect(
    within(attentionPanel).getByRole("button", {
      name: new RegExp(AWAITING_ENVELOPE_TITLE),
    }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("region", { name: LOADING_ATTENTION_LABEL }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("region", { name: LOADING_ENVELOPES_LABEL }),
  ).not.toBeInTheDocument();
});

it("renders recent and attention entries and opens the selected envelope", () => {
  const onOpen = vi.fn();

  render(
    <Dashboard
      {...BASE_PROPS}
      envelopes={[AWAITING_ENVELOPE, COMPLETED_ENVELOPE]}
      attention={{
        ...BASE_PROPS.attention,
        totalItems: 1,
        urgent: [AWAITING_ENVELOPE],
      }}
      onOpen={onOpen}
    />,
  );

  const recentTable = screen.getByRole("table");
  expect(within(recentTable).getByText(AWAITING_ENVELOPE_TITLE)).toBeTruthy();
  expect(within(recentTable).getByText(AWAITING_STATUS_LABEL)).toBeTruthy();
  expect(within(recentTable).getByText(COMPLETED_ENVELOPE_TITLE)).toBeTruthy();

  const attentionPanel = screen
    .getByRole("heading", { name: ATTENTION_PANEL_TITLE })
    .closest("section");
  expect(attentionPanel).not.toBeNull();
  if (attentionPanel === null) {
    throw new Error(ATTENTION_PANEL_MISSING_ERROR);
  }
  expect(
    within(attentionPanel)
      .getByText(AWAITING_ENVELOPE_TITLE)
      .closest(".attention-list"),
  ).toHaveClass("nexMotionReveal");
  expect(
    within(attentionPanel).queryByText(COMPLETED_ENVELOPE_TITLE),
  ).toBeNull();

  fireEvent.click(
    within(recentTable).getByRole("button", {
      name: `${AWAITING_ENVELOPE_TITLE}${AWAITING_ENVELOPE_ID}`,
    }),
  );

  expect(onOpen).toHaveBeenCalledWith(AWAITING_ENVELOPE);
});

it("shows the workspace attention total rather than the number of loaded rows", () => {
  render(
    <Dashboard
      {...BASE_PROPS}
      attention={{
        ...BASE_PROPS.attention,
        totalItems: 17,
        urgent: [AWAITING_ENVELOPE],
      }}
    />,
  );
  const attentionPanel = screen
    .getByRole("heading", { name: ATTENTION_PANEL_TITLE })
    .closest("section");
  if (attentionPanel === null) {
    throw new Error(ATTENTION_PANEL_MISSING_ERROR);
  }
  expect(within(attentionPanel).getByText("17")).toBeInTheDocument();
  expect(
    within(attentionPanel).getByText(AWAITING_ENVELOPE_TITLE),
  ).toBeInTheDocument();
  expect(
    within(attentionPanel).queryByText(DASHBOARD_ALL_CLEAR_TITLE),
  ).toBeNull();
});

it("wires creation, section navigation, and the notice close action", () => {
  const onFilter = vi.fn();
  const onNavigate = vi.fn();
  const onNew = vi.fn();

  render(
    <Dashboard
      {...BASE_PROPS}
      onFilter={onFilter}
      onNavigate={onNavigate}
      onNew={onNew}
    />,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "envelopes:envelope.list.create" }),
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: /dashboard:metrics\.pending\.label/,
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: /dashboard:viewAll/ }));

  expect(onNew).toHaveBeenCalledTimes(CREATION_CONTROL_COUNT);
  expect(onFilter).toHaveBeenCalledOnce();
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith(AppSections.Envelopes);
});
