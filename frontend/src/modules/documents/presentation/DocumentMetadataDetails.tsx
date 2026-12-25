import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Presents validated metadata for a single workspace document.
 *
 * @remarks
 * Size is shown in exact bytes; the timestamp uses the viewer's local timezone.
 *
 * @param root0 - Document metadata to display.
 *
 * @param root0.item - Validated metadata returned by the document API.
 *
 * @returns A labelled description list with a machine-readable creation time.
 *
 */
export function DocumentMetadataDetails({
  item,
}: {
  /**
   * Document whose validated metadata is displayed.
   *
   * @remarks
   * Values originate from the workspace collection response.
   *
   */
  readonly item: DocumentMetadata;
}) {
  const { t, language } = useNexSignVaultTranslation();
  const size = new Intl.NumberFormat(language).format(item.size);
  const createdAt = new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(item.createdAt));
  return (
    <dl
      aria-label={t("secondary:documents.metadataTitle", {
        name: item.name,
        id: item.id,
      })}
      className="document-metadata"
    >
      <div>
        <dt>{t("secondary:documents.metadataType")}</dt>
        <dd>{item.contentType}</dd>
      </div>
      <div>
        <dt>{t("secondary:documents.metadataSize")}</dt>
        <dd>{t("secondary:documents.metadataBytes", { size })}</dd>
      </div>
      <div>
        <dt>{t("secondary:documents.metadataCreated")}</dt>
        <dd>
          <time dateTime={item.createdAt}>{createdAt}</time>
        </dd>
      </div>
    </dl>
  );
}
