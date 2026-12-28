import { Skeleton } from "@nex-ui/react";

/**
 * Reserves pagination geometry while a collection page is unavailable.
 *
 * @remarks
 * The placeholder shares the pagination container classes so loaded controls
 * replace it in the same position. Its decorative content is hidden from
 * assistive technology and cannot receive focus or activation.
 *
 * @returns An inert pagination placeholder.
 *
 */
export function CollectionPaginationPlaceholder() {
  return (
    <div aria-hidden="true" className="pagination pagination-placeholder">
      <Skeleton height="0.75rem" width="8rem" />
      <div className="pagination-placeholder-controls">
        <Skeleton
          height="var(--nex-interactive-target-min-size)"
          width="7rem"
        />
        <Skeleton
          height="var(--nex-interactive-target-min-size)"
          width="10rem"
        />
      </div>
    </div>
  );
}
