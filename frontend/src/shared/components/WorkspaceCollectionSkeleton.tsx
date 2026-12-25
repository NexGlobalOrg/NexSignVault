import { Card, Skeleton, SkeletonRegion, SkeletonText } from "@nex-ui/react";

/**
 * Number of cards reserved for the initial workspace collection.
 *
 * @remarks
 * The grid wraps using the same responsive layout as loaded cards.
 *
 */
const placeholderKeys = ["first", "second", "third", "fourth"] as const;

/**
 * Localized description for the pending workspace collection.
 *
 * @remarks
 * Labels remain owned by the feature rendering the collection.
 *
 */
interface WorkspaceCollectionSkeletonProps {
  /**
   * Accessible description of the pending collection.
   *
   * @remarks
   * The region announces this once rather than announcing each shape.
   *
   */
  readonly label: string;
}

/**
 * Renders placeholders matching the workspace card collection layout.
 *
 * @remarks
 * The localized region is busy while its decorative cards remain inert.
 *
 * @param props - Accessible loading label supplied by the owning feature.
 *
 * @param props.label - Localized description of the pending collection.
 *
 * @returns A responsive workspace collection of placeholder cards.
 *
 */
export function WorkspaceCollectionSkeleton({
  label,
}: WorkspaceCollectionSkeletonProps) {
  return (
    <SkeletonRegion label={label}>
      <div aria-hidden="true" className="workspace-collection-grid">
        {placeholderKeys.map((key) => (
          <Card className="workspace-collection-card" key={key}>
            <h3>
              <Skeleton height="1em" shape="text" width="60%" />
            </h3>
            <p>
              <SkeletonText lines={2} />
            </p>
            <div className="workspace-collection-actions">
              <Skeleton height="var(--nex-control-height-sm)" width="6rem" />
              <Skeleton height="var(--nex-control-height-sm)" width="6rem" />
            </div>
          </Card>
        ))}
      </div>
    </SkeletonRegion>
  );
}
