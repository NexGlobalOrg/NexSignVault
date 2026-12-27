import { Skeleton } from "@nex-ui/react";

import type { ReactNode } from "react";

/**
 * Content slots rendered inside the shared listing toolbar composition.
 *
 * @remarks
 * Pages supply localized controls and count content so this composition stays
 * business-neutral and owns only layout and geometry rules.
 *
 */
interface ListingToolbarProps {
  /**
   * Optional leading controls rendered before the search field.
   *
   * @remarks
   * Listing pages with segmented quick filters place them in this slot.
   *
   */
  readonly leading?: ReactNode;
  /**
   * Primary search control that consumes remaining toolbar width.
   *
   * @remarks
   * Callers provide a labelled Nex UI search input.
   *
   */
  readonly search: ReactNode;
  /**
   * Filter and sorting controls sized by the shared toolbar styles.
   *
   * @remarks
   * Callers provide bounded Nex UI controls with the shared control class.
   *
   */
  readonly controls?: ReactNode;
  /**
   * Localized count text describing the current result collection.
   *
   * @remarks
   * An empty or omitted value keeps the reserved count slot without fabricating
   * a result count.
   *
   */
  readonly count?: string | undefined;
  /**
   * Indicates that the initial result count has not been received yet.
   *
   * @remarks
   * A decorative placeholder reserves count geometry during the request.
   *
   */
  readonly isCountPending?: boolean;
}

/**
 * Renders the canonical horizontal toolbar for listing pages.
 *
 * @remarks
 * Search consumes remaining desktop width, filter and sort controls stay
 * bounded, and the count slot reserves geometry across loading and loaded
 * states. Narrow viewports wrap and stack through shared toolbar styles.
 *
 * @param props - Toolbar slots and count loading state.
 *
 * @param props.leading - Optional segmented quick-filter controls.
 *
 * @param props.search - Labelled search control.
 *
 * @param props.controls - Filter and sorting controls.
 *
 * @param props.count - Localized result count text.
 *
 * @param props.isCountPending - Whether the initial count is still loading.
 *
 * @returns The listing toolbar composition.
 *
 */
export function ListingToolbar(props: ListingToolbarProps) {
  const { controls, count, isCountPending = false, leading, search } = props;
  const hasLeading = Boolean(leading);
  const hasControls = Boolean(controls);
  const hasCount = Boolean(count);
  const shouldShowCount = !isCountPending && hasCount;
  return (
    <div className="listing-toolbar">
      {hasLeading ? (
        <div className="listing-toolbar-leading">{leading}</div>
      ) : null}
      <div className="listing-toolbar-search">{search}</div>
      {hasControls ? (
        <div className="listing-toolbar-controls">{controls}</div>
      ) : null}
      <p className="listing-toolbar-count">
        {isCountPending ? (
          <Skeleton
            className="listing-toolbar-count-placeholder"
            height="0.75rem"
            width="8rem"
          />
        ) : null}
        {shouldShowCount ? count : null}
      </p>
    </div>
  );
}
