import { Skeleton, SkeletonRegion, SkeletonText } from "@nex-ui/react";

/**
 * Localized startup feedback supplied before translations finish initializing.
 *
 * @remarks The label is also used to name the busy region.
 *
 */
interface StartupSkeletonProps {
  /**
   * Startup status announced to assistive technology.
   *
   * @remarks The placeholder shapes themselves remain decorative.
   *
   */
  readonly label: string;
}

/**
 * Presents the application shell while startup dependencies initialize.
 *
 * @remarks The route is not yet available, so content placeholders remain generic.
 *
 * @param props - Localized startup announcement.
 *
 * @param props.label - Startup status announced to assistive technology.
 *
 * @returns A noninteractive shell-shaped loading composition.
 *
 */
export function StartupSkeleton({ label }: StartupSkeletonProps) {
  return (
    <SkeletonRegion label={label}>
      <div aria-hidden="true" className="app-shell">
        <aside className="sidebar">
          <div className="brand-row">
            <Skeleton height="24px" shape="circular" width="24px" />
            <Skeleton height="16px" width="110px" />
          </div>
          <div className="startup-sidebar-content">
            <Skeleton height="58px" width="100%" />
            <SkeletonText lines={5} />
          </div>
        </aside>
        <div className="main-panel">
          <div className="topbar">
            <Skeleton height="16px" width="160px" />
            <Skeleton height="32px" shape="circular" width="32px" />
          </div>
          <div className="page-content startup-content">
            <Skeleton height="30px" width="180px" />
            <Skeleton height="14px" width="min(280px, 100%)" />
            <div className="startup-card-grid">
              <Skeleton height="120px" width="100%" />
              <Skeleton height="120px" width="100%" />
              <Skeleton height="120px" width="100%" />
            </div>
            <Skeleton height="240px" width="100%" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}
