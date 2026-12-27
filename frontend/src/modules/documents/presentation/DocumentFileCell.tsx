import { Button, Icon } from "@nex-ui/react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";
import { formatFileTypeLabel } from "@/shared/formatting/presentation-formatters.js";

/**
 * Inputs for one document's file-name download control.
 *
 * @remarks
 * The file name activates the existing workspace-scoped download mutation.
 *
 */
interface DocumentFileCellProps {
  /**
   * Document represented by the table row.
   *
   * @remarks
   * Its name labels the download action.
   *
   */
  readonly item: DocumentMetadata;
  /**
   * Workspace-scoped download mutation state.
   *
   * @remarks
   * The control is disabled while any download is pending.
   *
   */
  readonly download: ReturnType<typeof useDocumentLibrary>["download"];
}

/**
 * Renders a document file icon and its download-capable name.
 *
 * @remarks
 * The visible name truncates while the full name remains available to assistive
 * technology and as the download action's accessible label.
 *
 * @param props - Document metadata and download mutation state.
 *
 * @param props.download - Workspace-scoped download mutation state.
 *
 * @param props.item - Document metadata represented by this table row.
 *
 * @returns A compact file-name cell for the document table.
 *
 */
export function DocumentFileCell({ download, item }: DocumentFileCellProps) {
  const { t } = useNexSignVaultTranslation();
  const isDownloading = download.isPending && download.variables.id === item.id;
  const fileTypeLabel = formatFileTypeLabel(item.contentType, t);
  return (
    <div className="document-file-cell">
      <span aria-hidden="true" className="document-file-icon">
        <Icon name="file-text" size={18} />
      </span>
      <Button
        className="document-file-button"
        contentLayout="custom"
        disabled={download.isPending}
        loading={isDownloading}
        loadingLabel={t("secondary:documents.downloading")}
        onClick={() => {
          download.mutate(item);
        }}
        variant="ghost"
      >
        <span className="document-file-name">{item.name}</span>
        <span className="document-file-type">{fileTypeLabel}</span>
        <span className="sr-only">{t("secondary:documents.download")}</span>
      </Button>
    </div>
  );
}
