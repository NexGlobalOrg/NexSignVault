import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DashboardHeading,
  DashboardMetrics,
} from "@/modules/dashboard/presentation/components/DashboardIntro.js";
import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
} from "@/modules/envelopes/presentation/index.js";

/**
 * Accessible name for the dashboard's metric group.
 *
 * @remarks
 * The mocked translator keeps the component's label key visible in the test.
 *
 */
const METRICS_REGION_LABEL = "dashboard:metricsLabel";
/**
 * Number of metric cards rendered by the dashboard.
 *
 * @remarks
 * The component presents pending, completed, and draft counts.
 *
 */
const METRIC_CARD_COUNT = 3;
/**
 * Local hours selected for greeting period assertions.
 *
 * @remarks
 * Values represent morning, afternoon and evening periods.
 *
 */
const MORNING_HOUR = 8;
/**
 * Afternoon hour used by greeting assertions.
 *
 * @remarks
 * It is after noon but before the evening boundary.
 *
 */
const AFTERNOON_HOUR = 14;
/**
 * Evening hour used by greeting assertions.
 *
 * @remarks
 * It is after the evening boundary.
 *
 */
const EVENING_HOUR = 20;
/**
 * Year used by the fake clock.
 *
 * @remarks
 * A fixed date keeps greeting expectations deterministic.
 *
 */
const TEST_YEAR = 2026;
/**
 * Zero-based month index for December.
 *
 * @remarks
 * Date months are zero-based.
 *
 */
const TEST_MONTH = 11;
/**
 * Day used by the fake clock.
 *
 * @remarks
 * The specific day does not affect greeting selection.
 *
 */
const TEST_DAY = 26;

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
  }),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("DashboardHeading", () => {
  it("shows the localized greeting and requests envelope creation", () => {
    const onNew = vi.fn();

    render(<DashboardHeading onNew={onNew} />);

    expect(
      screen.getByRole("heading", { name: /dashboard:greeting/ }),
    ).toBeTruthy();
    expect(screen.getByText("dashboard:intro")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "envelopes:envelope.list.create",
      }),
    );

    expect(onNew).toHaveBeenCalledOnce();
  });
});

it("formats validated metric counts with the expected padding", () => {
  const onFilter = vi.fn();

  render(
    <DashboardMetrics
      completedCount={4}
      draftCount={0}
      hasData
      isFetching={false}
      isLoading={false}
      onFilter={onFilter}
      pendingCount={12}
    />,
  );

  const metrics = screen.getByRole("region", {
    name: METRICS_REGION_LABEL,
  });

  expect(within(metrics).getByText("12")).toBeTruthy();
  expect(within(metrics).getByText("04")).toBeTruthy();
  expect(within(metrics).getByText("00")).toBeTruthy();
});

it("selects the corresponding server filter when each metric is activated", () => {
  const onFilter = vi.fn();

  render(
    <DashboardMetrics
      completedCount={4}
      draftCount={0}
      hasData
      isFetching={false}
      isLoading={false}
      onFilter={onFilter}
      pendingCount={12}
    />,
  );

  const metrics = screen.getByRole("region", {
    name: METRICS_REGION_LABEL,
  });

  fireEvent.click(
    within(metrics).getByRole("button", {
      name: /dashboard:metrics\.pending\.label/,
    }),
  );
  fireEvent.click(
    within(metrics).getByRole("button", {
      name: /dashboard:metrics\.completed\.label/,
    }),
  );
  fireEvent.click(
    within(metrics).getByRole("button", {
      name: /dashboard:metrics\.drafts\.label/,
    }),
  );

  expect(onFilter.mock.calls).toEqual([
    [EnvelopeFilters.InProgress],
    [EnvelopeDisplayStatuses.Completed],
    [EnvelopeDisplayStatuses.Draft],
  ]);
});

it("distinguishes unavailable, initial loading, and cached metric values", () => {
  const onFilter = vi.fn();
  const { rerender } = render(
    <DashboardMetrics
      completedCount={0}
      draftCount={0}
      hasData={false}
      isFetching={false}
      isLoading={false}
      onFilter={onFilter}
      pendingCount={0}
    />,
  );

  expect(screen.getAllByText("—")).toHaveLength(METRIC_CARD_COUNT);

  rerender(
    <DashboardMetrics
      completedCount={0}
      draftCount={0}
      hasData={false}
      isFetching={false}
      isLoading
      onFilter={onFilter}
      pendingCount={0}
    />,
  );

  expect(screen.queryByText("—")).toBeNull();
  expect(
    screen.getByRole("region", { name: METRICS_REGION_LABEL }),
  ).toBeTruthy();

  rerender(
    <DashboardMetrics
      completedCount={4}
      draftCount={0}
      hasData
      isFetching
      isLoading
      onFilter={onFilter}
      pendingCount={12}
    />,
  );

  expect(screen.getByText("12")).toHaveClass("nexMotionReveal");
  expect(screen.getByText("04")).toBeInTheDocument();
  expect(screen.queryByText("—")).not.toBeInTheDocument();
});

it.each([
  [
    MORNING_HOUR,
    "dashboard:greetingMorning",
    "dashboard:greetingMorningGeneric",
  ],
  [
    AFTERNOON_HOUR,
    "dashboard:greetingAfternoon",
    "dashboard:greetingAfternoonGeneric",
  ],
  [
    EVENING_HOUR,
    "dashboard:greetingEvening",
    "dashboard:greetingEveningGeneric",
  ],
])(
  "selects the %s-hour greeting with and without a session name",
  (hour, namedKey, genericKey) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(TEST_YEAR, TEST_MONTH, TEST_DAY, hour, 0, 0));
    const { unmount } = render(
      <DashboardHeading firstName="Alex" onNew={vi.fn()} />,
    );
    expect(screen.getByRole("heading", { name: namedKey })).toBeTruthy();
    unmount();
    render(<DashboardHeading onNew={vi.fn()} />);
    expect(screen.getByRole("heading", { name: genericKey })).toBeTruthy();
  },
);
