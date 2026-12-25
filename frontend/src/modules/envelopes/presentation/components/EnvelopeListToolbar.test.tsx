import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { EnvelopeListToolbar } from "@/modules/envelopes/presentation/components/EnvelopeListToolbar.js";
import {
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
} from "@/modules/envelopes/presentation/models/envelope.js";
import type {
  EnvelopeDisplayStatus,
  EnvelopeFilter,
} from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Accessible label identifying the advanced-filter trigger.
 *
 * @remarks
 * The mocked translator returns keys so assertions can target stable copy IDs.
 *
 */
const FILTER_ACTION_LABEL = "envelopes:envelope.list.filter";
/**
 * Accessible title identifying the advanced-filter dialog.
 *
 * @remarks
 * The value follows the same stable-key convention as the mocked translation.
 *
 */
const FILTER_DIALOG_TITLE = "envelopes:envelope.list.filterDialogTitle";
/**
 * Accessible label identifying the action that commits draft filters.
 *
 * @remarks
 * Tests use the label to distinguish applying from clearing a selection.
 *
 */
const APPLY_FILTERS_LABEL = "envelopes:envelope.list.applyFilters";
/**
 * Accessible label identifying the envelope search input.
 *
 * @remarks
 * It is shared by search and pending-state assertions.
 *
 */
const SEARCH_INPUT_LABEL = "envelopes:envelope.list.search";
/**
 * Accessible label identifying the search-clear action.
 *
 * @remarks
 * The control appears only after search text has been entered.
 *
 */
const CLEAR_SEARCH_LABEL = "envelopes:envelope.list.clearSearch";
/**
 * Accessible label identifying pending envelope search work.
 *
 * @remarks
 * The toolbar announces this state while a matching request is pending.
 *
 */
const SEARCHING_LABEL = "common:app.searchingEnvelopes";
/**
 * Accessible label identifying the clear-filter action.
 *
 * @remarks
 * Clearing only changes the draft selection until the user applies it.
 *
 */
const CLEAR_FILTERS_LABEL = "envelopes:envelope.list.clearFilters";
/**
 * Accessible label identifying a draft lifecycle status.
 *
 * @remarks
 * The advanced filter exposes this option as a checkbox.
 *
 */
const DRAFT_STATUS_LABEL = "envelopes:envelope.status.draft";
/**
 * Accessible label identifying a completed lifecycle status.
 *
 * @remarks
 * The advanced filter exposes this option as a checkbox.
 *
 */
const COMPLETED_STATUS_LABEL = "envelopes:envelope.status.completed";
/**
 * Accessible property identifying a selected quick-filter button.
 *
 * @remarks
 * Tests assert the active and inactive state through this ARIA attribute.
 *
 */
const PRESSED_STATE_ATTRIBUTE = "aria-pressed";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => {
  /**
   * Returns stable translation keys for toolbar component assertions.
   *
   * @remarks
   * The mock includes a status interpolation only where the component requests
   * a dynamic chip label.
   *
   * @param key - Translation key requested by the toolbar.
   *
   * @param values - Optional status text interpolated into a chip label.
   *
   * @param values.status - Status inserted into the localized removal label.
   *
   * @returns The key with its status value when supplied.
   *
   */
  function translateToolbarLabel(
    key: string,
    values?: {
      /**
       * Status value interpolated into the removal label.
       *
       * @remarks
       * The mock includes it only for a chip-removal translation.
       *
       */
      status?: string;
    },
  ): string {
    const hasStatusValue = values?.status !== undefined;

    return hasStatusValue ? `${key} ${values.status}` : key;
  }

  return {
    useNexSignVaultTranslation: () => ({
      t: translateToolbarLabel,
    }),
  };
});

afterEach(cleanup);

/**
 * Renders the toolbar with overridable state and callback defaults.
 *
 * @remarks
 * Each callback defaults to a spy so tests can inspect interactions without
 * requiring a separate page-level state owner.
 *
 * @param options - Optional toolbar state and interaction callbacks.
 *
 * @param options.filter - Selected quick filter, if one matches the current state.
 *
 * @param options.isSearching - Whether current search work is pending.
 *
 * @param options.onApplyStatusFilters - Callback receiving applied lifecycle statuses.
 *
 * @param options.onFilter - Callback receiving a selected quick filter.
 *
 * @param options.onSearch - Callback receiving changed search text.
 *
 * @param options.search - Current immediate search text.
 *
 * @param options.statuses - Lifecycle statuses currently applied.
 *
 * @returns The rendered toolbar and query controls.
 *
 */
function renderToolbar(
  options?: Partial<Parameters<typeof EnvelopeListToolbar>[0]>,
) {
  const props: Parameters<typeof EnvelopeListToolbar>[0] = {
    filter: EnvelopeFilters.All,
    isSearching: false,
    onApplyStatusFilters: vi.fn(),
    onFilter: vi.fn(),
    onSearch: vi.fn(),
    search: "",
    statuses: [],
    ...options,
  };

  return render(<EnvelopeListToolbar {...props} />);
}

it("exposes the selected quick filter as a pressed button", () => {
  const onFilter = vi.fn<(filter: EnvelopeFilter) => void>();

  renderToolbar({ onFilter });

  const filterGroup = screen.getByRole("group", {
    name: "envelopes:envelope.list.filterTabs",
  });
  const allFilter = within(filterGroup).getByRole("button", {
    name: "envelopes:envelope.filters.all",
  });
  const inProgressFilter = within(filterGroup).getByRole("button", {
    name: "envelopes:envelope.filters.in_progress",
  });

  expect(allFilter).toHaveAttribute(PRESSED_STATE_ATTRIBUTE, "true");
  expect(inProgressFilter).toHaveAttribute(PRESSED_STATE_ATTRIBUTE, "false");

  fireEvent.click(inProgressFilter);

  expect(onFilter).toHaveBeenCalledWith(EnvelopeFilters.InProgress);
});

it("opens draft status controls and applies a multi-status selection", async () => {
  const onApplyStatusFilters =
    vi.fn<(statuses: readonly EnvelopeDisplayStatus[]) => void>();

  renderToolbar({ onApplyStatusFilters });
  fireEvent.click(screen.getByRole("button", { name: FILTER_ACTION_LABEL }));

  const dialog = await screen.findByRole("dialog", {
    name: FILTER_DIALOG_TITLE,
  });
  const completedCheckbox = within(dialog).getByRole("checkbox", {
    name: COMPLETED_STATUS_LABEL,
  });
  const draftCheckbox = within(dialog).getByRole("checkbox", {
    name: DRAFT_STATUS_LABEL,
  });

  fireEvent.click(completedCheckbox);
  fireEvent.click(draftCheckbox);
  fireEvent.click(
    within(dialog).getByRole("button", { name: APPLY_FILTERS_LABEL }),
  );

  expect(onApplyStatusFilters).toHaveBeenCalledWith([
    EnvelopeDisplayStatuses.Completed,
    EnvelopeDisplayStatuses.Draft,
  ]);
});

it("clears filter drafts without applying until the user confirms", async () => {
  const onApplyStatusFilters =
    vi.fn<(statuses: readonly EnvelopeDisplayStatus[]) => void>();

  renderToolbar({
    onApplyStatusFilters,
    statuses: [EnvelopeDisplayStatuses.Draft],
  });
  fireEvent.click(screen.getByRole("button", { name: FILTER_ACTION_LABEL }));

  const dialog = await screen.findByRole("dialog", {
    name: FILTER_DIALOG_TITLE,
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: CLEAR_FILTERS_LABEL }),
  );

  expect(onApplyStatusFilters).not.toHaveBeenCalled();
  expect(
    within(dialog).getByRole("checkbox", {
      name: DRAFT_STATUS_LABEL,
    }),
  ).not.toBeChecked();

  fireEvent.click(
    within(dialog).getByRole("button", { name: APPLY_FILTERS_LABEL }),
  );

  expect(onApplyStatusFilters).toHaveBeenCalledWith([]);
});

it("removes an applied status from its chip and shows the remaining selection", () => {
  const onApplyStatusFilters =
    vi.fn<(statuses: readonly EnvelopeDisplayStatus[]) => void>();

  renderToolbar({
    onApplyStatusFilters,
    statuses: [
      EnvelopeDisplayStatuses.Completed,
      EnvelopeDisplayStatuses.Draft,
    ],
  });

  fireEvent.click(
    screen.getByRole("button", {
      name: `envelopes:envelope.list.removeStatus ${COMPLETED_STATUS_LABEL}`,
    }),
  );

  expect(onApplyStatusFilters).toHaveBeenCalledWith([
    EnvelopeDisplayStatuses.Draft,
  ]);
  expect(
    screen.getByRole("group", {
      name: "envelopes:envelope.list.activeFilters",
    }),
  ).toBeInTheDocument();
});

it("forwards search text, announces pending work, and clears an active query", () => {
  const onSearch = vi.fn<(value: string) => void>();
  const { rerender } = renderToolbar({ onSearch });

  fireEvent.change(
    screen.getByRole("searchbox", { name: SEARCH_INPUT_LABEL }),
    {
      target: { value: "agreement" },
    },
  );
  expect(onSearch).toHaveBeenCalledWith("agreement");
  expect(screen.queryByRole("button", { name: CLEAR_SEARCH_LABEL })).toBeNull();
  expect(screen.queryByLabelText(SEARCHING_LABEL)).toBeNull();

  rerender(
    <EnvelopeListToolbar
      filter={EnvelopeFilters.All}
      isSearching
      onApplyStatusFilters={vi.fn()}
      onFilter={vi.fn()}
      onSearch={onSearch}
      search="agreement"
      statuses={[]}
    />,
  );

  expect(
    screen.getByRole("button", { name: CLEAR_SEARCH_LABEL }),
  ).toBeVisible();
  expect(screen.getByLabelText(SEARCHING_LABEL)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: CLEAR_SEARCH_LABEL }));
  expect(onSearch).toHaveBeenLastCalledWith("");
});
