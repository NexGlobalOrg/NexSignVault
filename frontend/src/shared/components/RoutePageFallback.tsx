import { Skeleton, SkeletonRegion } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Renders a lightweight contextual skeleton while a route chunk loads.
 *
 * @remarks
 * Route pages are code-split for performance. The fallback preserves the page
 * container, announces loading accessibly, and avoids layout jumps when the
 * destination page replaces it.
 *
 * @returns A page-shaped loading skeleton.
 *
 */
export function RoutePageFallback() {
  const { t } = useNexSignVaultTranslation();

  return (
    <div className="page-content workspace-collection-page route-page-fallback">
      <SkeletonRegion label={t("common:app.loadingPage")}>
        <div className="route-page-fallback-content">
          <Skeleton height="1.75rem" width="12rem" />
          <Skeleton height="0.875rem" width="65%" />
          <Skeleton height="12rem" width="100%" />
        </div>
      </SkeletonRegion>
    </div>
  );
}
