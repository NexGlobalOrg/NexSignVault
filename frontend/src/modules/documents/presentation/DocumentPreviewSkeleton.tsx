import { Skeleton, SkeletonRegion } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Reserves a document-shaped preview while PDF content is unavailable.
 *
 * @remarks
 * The placeholder is decorative and uses a localized busy announcement.
 *
 * @returns A responsive placeholder for the pending PDF page.
 *
 */
export function DocumentPreviewSkeleton() {
  const { t } = useNexSignVaultTranslation();
  return (
    <SkeletonRegion label={t("secondary:documents.previewLoading")}>
      <Skeleton
        className="document-preview-placeholder"
        height="auto"
        width="min(100%, 38rem)"
      />
    </SkeletonRegion>
  );
}
