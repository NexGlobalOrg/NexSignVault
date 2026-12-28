import {
  Button,
  CheckboxGroup,
  FilterChip,
  FilterChipGroup,
  FilterPopover,
  Icon,
  SearchInput,
} from "@nex-ui/react";
import { useState, type MouseEvent } from "react";

import { envelopeListConstraints } from "@nexsignvault/contracts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";
import {
  envelopeFilterOptions,
  EnvelopeDisplayStatuses,
  EnvelopeFilters,
  type EnvelopeDisplayStatus,
  type EnvelopeFilter,
} from "@/modules/envelopes/presentation/models/envelope.js";
import { ListingToolbar } from "@/shared/components/ListingToolbar.js";

/**
 * Maps quick filters to their localized tab labels.
 *
 * @remarks
 * Keys share the envelope namespace with the toolbar and preserve the display
 * labels independently of stable API status values.
 *
 */
const filterTranslationKeys: Record<
  EnvelopeFilter,
  NexSignVaultTranslationKey
> = {
  [EnvelopeFilters.All]: "envelopes:envelope.filters.all",
  [EnvelopeFilters.InProgress]: "envelopes:envelope.filters.in_progress",
  [EnvelopeDisplayStatuses.Completed]: "envelopes:envelope.filters.completed",
  [EnvelopeDisplayStatuses.Draft]: "envelopes:envelope.filters.draft",
};

/**
 * Maps canonical lifecycle statuses to localized filter-option labels.
 *
 * @remarks
 * Both filter checkboxes and removable chips use the same status wording.
 *
 */
const statusTranslationKeys: Record<
  EnvelopeDisplayStatus,
  NexSignVaultTranslationKey
> = {
  [EnvelopeDisplayStatuses.AwaitingSignature]:
    "envelopes:envelope.status.awaiting_signature",
  [EnvelopeDisplayStatuses.Cancelled]: "envelopes:envelope.status.cancelled",
  [EnvelopeDisplayStatuses.Completed]: "envelopes:envelope.status.completed",
  [EnvelopeDisplayStatuses.Draft]: "envelopes:envelope.status.draft",
  [EnvelopeDisplayStatuses.Expired]: "envelopes:envelope.status.expired",
  [EnvelopeDisplayStatuses.ExpiringSoon]:
    "envelopes:envelope.status.expiring_soon",
  [EnvelopeDisplayStatuses.InReview]: "envelopes:envelope.status.in_review",
};

/**
 * Status choices displayed in the advanced envelope filter.
 *
 * @remarks
 * The order is intentional and is independent of the order selected by users.
 *
 */
const statusOptions: readonly EnvelopeDisplayStatus[] = [
  EnvelopeDisplayStatuses.AwaitingSignature,
  EnvelopeDisplayStatuses.InReview,
  EnvelopeDisplayStatuses.ExpiringSoon,
  EnvelopeDisplayStatuses.Completed,
  EnvelopeDisplayStatuses.Draft,
];

/**
 * Describes the controlled envelope search and applied filter state.
 *
 * @remarks
 * The parent owns these values so query state remains outside this presentation
 * component.
 *
 */
interface EnvelopeListToolbarProps {
  /**
   * Selected quick-filter tab, or null for a custom status combination.
   *
   * @remarks
   * Custom combinations are represented by the applied statuses instead.
   *
   */
  readonly filter: EnvelopeFilter | null;
  /**
   * Localized result count shown in the toolbar count slot.
   *
   * @remarks
   * The count remains absent before the collection response is available.
   *
   */
  readonly count?: string | undefined;
  /**
   * Whether the initial result count is still waiting for a response.
   *
   * @remarks
   * A decorative placeholder reserves count geometry during the request.
   *
   */
  readonly isCountPending?: boolean | undefined;
  /**
   * Whether the search field should present its own progress indicator.
   *
   * @remarks
   * Omit this indicator when the result region already announces loading.
   *
   */
  readonly isSearching: boolean;
  /**
   * Lifecycle statuses currently applied to the remote collection.
   *
   * @remarks
   * These values drive the checkboxes' applied count and removable chips.
   *
   */
  readonly statuses: readonly EnvelopeDisplayStatus[];
  /**
   * Selects one of the quick-filter tabs.
   *
   * @remarks
   * The parent translates the selected tab into server query values.
   *
   */
  readonly onFilter: (value: EnvelopeFilter) => void;
  /**
   * Applies a complete set of lifecycle status values.
   *
   * @remarks
   * The callback receives all selected statuses in one update.
   *
   */
  readonly onApplyStatusFilters: (
    statuses: readonly EnvelopeDisplayStatus[],
  ) => void;
  /**
   * Updates the immediate search input value.
   *
   * @remarks
   * The parent handles debounce and server-side query updates.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Current immediate search text.
   *
   * @remarks
   * The value remains controlled while a debounced query is pending.
   *
   */
  readonly search: string;
}

/**
 * Renders the selectable quick filters as a named button group.
 *
 * @remarks
 * Each button exposes the active state through its pressed accessibility
 * property and reports changes to the parent.
 *
 * @param root0 - The active quick filter and its change callback.
 *
 * @param root0.filter - Selected quick filter, if the applied state matches one.
 *
 * @param root0.onFilter - Callback that changes the active quick filter.
 *
 * @returns The accessible quick-filter buttons.
 *
 */
function EnvelopeFilterGroup({
  filter,
  onFilter,
}: Pick<EnvelopeListToolbarProps, "filter" | "onFilter">) {
  const { t } = useNexSignVaultTranslation();

  return (
    <div
      aria-label={t("envelopes:envelope.list.filterTabs")}
      className="filter-tabs"
      role="group"
    >
      {envelopeFilterOptions.map((item) => {
        const isSelectedFilter = filter === item;

        return (
          <Button
            aria-pressed={isSelectedFilter}
            className={`filter-tab ${isSelectedFilter ? "filter-tab-active" : ""}`}
            contentLayout="custom"
            key={item}
            onClick={() => {
              onFilter(item);
            }}
            variant="ghost"
          >
            {t(filterTranslationKeys[item])}
          </Button>
        );
      })}
    </div>
  );
}

/**
 * Renders applied statuses as individually removable filter chips.
 *
 * @remarks
 * Removing one chip commits the remaining statuses immediately.
 *
 * @param root0 - Applied statuses and the callback that replaces them.
 *
 * @param root0.onApplyStatusFilters - Callback committing the remaining selection.
 *
 * @param root0.statuses - Lifecycle filters currently applied to the remote query.
 *
 * @returns A labeled group of filter chips, or null when no status is active.
 *
 */
function AppliedStatusFilters({
  onApplyStatusFilters,
  statuses,
}: Pick<EnvelopeListToolbarProps, "onApplyStatusFilters" | "statuses">) {
  const { t } = useNexSignVaultTranslation();
  const hasNoActiveStatuses = statuses.length === 0;

  if (hasNoActiveStatuses) {
    return null;
  }

  return (
    <FilterChipGroup
      className="envelope-filter-chips"
      label={t("envelopes:envelope.list.activeFilters")}
    >
      {statuses.map((status) => {
        const statusLabel = t(statusTranslationKeys[status]);

        return (
          <FilterChip
            key={status}
            onRemove={() => {
              onApplyStatusFilters(
                statuses.filter((selectedStatus) => selectedStatus !== status),
              );
            }}
            removeLabel={t("envelopes:envelope.list.removeStatus", {
              status: statusLabel,
            })}
          >
            {statusLabel}
          </FilterChip>
        );
      })}
    </FilterChipGroup>
  );
}

/**
 * Describes the draft state and actions required by the anchored filter panel.
 *
 * @remarks
 * Draft changes remain local until the user applies them.
 *
 */
interface StatusFilterPopoverProps {
  /**
   * Button used as the overlay positioning anchor.
   *
   * @remarks
   * The shared popover uses it for collision-aware placement.
   *
   */
  readonly anchorElement: HTMLButtonElement;
  /**
   * Number of statuses currently applied to the remote query.
   *
   * @remarks
   * This count is displayed beside the filter actions.
   *
   */
  readonly activeCount: number;
  /**
   * Whether the anchored panel is currently visible.
   *
   * @remarks
   * The filter trigger reflects the same state through aria-expanded.
   *
   */
  readonly isOpen: boolean;
  /**
   * Draft status values shown by the checkbox group.
   *
   * @remarks
   * The values are not applied to the collection until confirmation.
   *
   */
  readonly draftStatuses: readonly EnvelopeDisplayStatus[];
  /**
   * Applies the draft status selection to the collection query.
   *
   * @remarks
   * The parent owns the query and canonicalizes the selected statuses.
   *
   */
  readonly onApplyStatusFilters: (
    statuses: readonly EnvelopeDisplayStatus[],
  ) => void;
  /**
   * Clears only the draft selection.
   *
   * @remarks
   * The change is not committed until the user applies it.
   *
   */
  readonly onClearDraftStatuses: () => void;
  /**
   * Closes the panel without committing its draft values.
   *
   * @remarks
   * A later opening starts from the currently applied selection.
   *
   */
  readonly onClose: () => void;
  /**
   * Updates the draft values as checkboxes change.
   *
   * @remarks
   * The checkbox group remains controlled by this draft value.
   *
   */
  readonly onDraftStatusesChange: (
    statuses: readonly EnvelopeDisplayStatus[],
  ) => void;
}

/**
 * Renders the anchored panel for editing lifecycle-status filters.
 *
 * @remarks
 * Applying commits the draft, while clear and checkbox changes stay local until
 * that explicit action.
 *
 * @param root0 - Anchor, draft values, visibility, and filter actions.
 *
 * @param root0.anchorElement - Button used to position the overlay.
 *
 * @param root0.activeCount - Number of currently applied statuses.
 *
 * @param root0.draftStatuses - Status choices currently checked in the panel.
 *
 * @param root0.isOpen - Whether the panel is visible.
 *
 * @param root0.onApplyStatusFilters - Callback committing the draft selection.
 *
 * @param root0.onClearDraftStatuses - Callback emptying only the draft selection.
 *
 * @param root0.onClose - Callback closing the panel without applying.
 *
 * @param root0.onDraftStatusesChange - Callback updating the draft selection.
 *
 * @returns The localized status filter popover.
 *
 */
function StatusFilterPopover({
  anchorElement,
  activeCount,
  draftStatuses,
  isOpen,
  onApplyStatusFilters,
  onClearDraftStatuses,
  onClose,
  onDraftStatusesChange,
}: StatusFilterPopoverProps) {
  const { t } = useNexSignVaultTranslation();

  return (
    <FilterPopover
      activeCount={activeCount}
      activeCountLabel={t("envelopes:envelope.list.activeStatusCount", {
        count: activeCount,
      })}
      anchorElement={anchorElement}
      applyLabel={t("envelopes:envelope.list.applyFilters")}
      cancelLabel={t("envelopes:envelope.list.cancelFilters")}
      clearLabel={t("envelopes:envelope.list.clearFilters")}
      closeLabel={t("envelopes:envelope.list.closeFilters")}
      id="envelope-status-filter-panel"
      onApply={() => {
        onApplyStatusFilters(draftStatuses);
        onClose();
      }}
      onClear={onClearDraftStatuses}
      onClose={onClose}
      open={isOpen}
      title={t("envelopes:envelope.list.filterDialogTitle")}
    >
      <CheckboxGroup
        label={t("envelopes:envelope.table.status")}
        name="envelope-status"
        onValueChange={onDraftStatusesChange}
        options={statusOptions.map((status) => ({
          label: t(statusTranslationKeys[status]),
          value: status,
        }))}
        value={draftStatuses}
      />
    </FilterPopover>
  );
}

/**
 * Describes visibility and activation behavior for the advanced-filter trigger.
 *
 * @remarks
 * The trigger exposes whether its associated status panel is expanded.
 *
 */
interface StatusFilterTriggerProps {
  /**
   * Whether the advanced status panel is open.
   *
   * @remarks
   * This value is reflected by the button's aria-expanded attribute.
   *
   */
  readonly isOpen: boolean;
  /**
   * Opens or closes the anchored status panel.
   *
   * @remarks
   * The event target becomes the panel's positioning anchor.
   *
   */
  readonly onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Renders the button that opens the advanced status filter.
 *
 * @remarks
 * The expanded state and filter icon are exposed alongside its localized name.
 *
 * @param root0 - Expanded state and activation callback.
 *
 * @param root0.isOpen - Whether the associated status panel is visible.
 *
 * @param root0.onClick - Callback opening or closing the panel.
 *
 * @returns The accessible advanced-filter trigger.
 *
 */
function StatusFilterTrigger({ isOpen, onClick }: StatusFilterTriggerProps) {
  const { t } = useNexSignVaultTranslation();

  return (
    <Button
      aria-controls="envelope-status-filter-panel"
      aria-expanded={isOpen}
      onClick={onClick}
      variant="secondary"
    >
      <Icon name="list-filter" size={16} />
      {t("envelopes:envelope.list.filter")}
      <Icon name="chevron-down" size={14} />
    </Button>
  );
}

/**
 * Opens an anchored status filter panel with draft and applied selections.
 *
 * @remarks
 * Closing discards only visibility state; the parent-owned selection changes
 * only after the user applies a draft.
 *
 * @param root0 - Applied statuses and the callback that commits filter changes.
 *
 * @param root0.onApplyStatusFilters - Callback committing selected values.
 *
 * @param root0.statuses - Applied lifecycle statuses.
 *
 * @returns The filter trigger and collision-aware status panel.
 *
 */
function AdvancedStatusFilter({
  onApplyStatusFilters,
  statuses,
}: Pick<EnvelopeListToolbarProps, "onApplyStatusFilters" | "statuses">) {
  const [anchorElement, setAnchorElement] = useState<HTMLButtonElement | null>(
    null,
  );
  const [isOpen, setIsOpen] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState(statuses);
  const activeCount = statuses.length;
  const hasAnchorElement = anchorElement !== null;

  /**
   * Opens the panel with a fresh draft or closes the current panel.
   *
   * @remarks
   * Reopening copies the latest applied selection so cancelled drafts cannot
   * leak into a later editing session.
   *
   * @param event - Activation event from the filter trigger button.
   *
   * @returns The anchor, draft selection, or visibility state is updated.
   *
   */
  function toggleFilters(event: MouseEvent<HTMLButtonElement>): void {
    setAnchorElement(event.currentTarget);

    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setDraftStatuses([...statuses]);
    setIsOpen(true);
  }

  return (
    <>
      <StatusFilterTrigger isOpen={isOpen} onClick={toggleFilters} />
      {hasAnchorElement && (
        <StatusFilterPopover
          activeCount={activeCount}
          anchorElement={anchorElement}
          draftStatuses={draftStatuses}
          isOpen={isOpen}
          onApplyStatusFilters={onApplyStatusFilters}
          onClearDraftStatuses={() => {
            setDraftStatuses([]);
          }}
          onClose={() => {
            setIsOpen(false);
          }}
          onDraftStatusesChange={setDraftStatuses}
        />
      )}
    </>
  );
}

/**
 * Renders controlled envelope search, quick tabs, and advanced status filters.
 *
 * @remarks
 * Search text is controlled by the parent; status chips are derived from the
 * same applied filter values used for the remote query.
 *
 * @param root0 - Search state, active filter values, and update callbacks.
 *
 * @param root0.count - Localized result count text, when available.
 *
 * @param root0.filter - Selected quick-filter tab, if one matches the state.
 *
 * @param root0.isCountPending - Whether the initial result count is loading.
 *
 * @param root0.isSearching - Whether to show progress in the search input.
 *
 * @param root0.onApplyStatusFilters - Callback applying a full status selection.
 *
 * @param root0.onFilter - Callback changing the selected quick filter.
 *
 * @param root0.onSearch - Callback updating the immediate search value.
 *
 * @param root0.search - Current immediate search text.
 *
 * @param root0.statuses - Lifecycle statuses currently applied to the query.
 *
 * @returns The localized collection-control toolbar and removable chips.
 *
 */
export function EnvelopeListToolbar({
  count,
  filter,
  isCountPending = false,
  isSearching,
  onApplyStatusFilters,
  onFilter,
  onSearch,
  search,
  statuses,
}: EnvelopeListToolbarProps) {
  const { t } = useNexSignVaultTranslation();
  const searchLabel = t("envelopes:envelope.list.search");

  return (
    <div className="envelope-list-controls">
      <ListingToolbar
        controls={
          <AdvancedStatusFilter
            onApplyStatusFilters={onApplyStatusFilters}
            statuses={statuses}
          />
        }
        count={count}
        isCountPending={isCountPending}
        leading={<EnvelopeFilterGroup filter={filter} onFilter={onFilter} />}
        search={
          <SearchInput
            aria-describedby="envelope-search-description"
            clearLabel={t("envelopes:envelope.list.clearSearch")}
            id="envelope-list-search"
            isPending={isSearching}
            label={searchLabel}
            maxLength={envelopeListConstraints.maximumSearchLength}
            onValueChange={onSearch}
            pendingLabel={t("common:app.searchingEnvelopes")}
            placeholder={searchLabel}
            value={search}
          />
        }
      />
      <p className="sr-only" id="envelope-search-description">
        {t("envelopes:envelope.list.searchDescription")}
      </p>
      <AppliedStatusFilters
        onApplyStatusFilters={onApplyStatusFilters}
        statuses={statuses}
      />
    </div>
  );
}
