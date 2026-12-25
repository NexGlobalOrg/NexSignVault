import { Button } from "@nex-ui/react";
import { useRef, useState, type RefObject } from "react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentMetadataDetails } from "@/modules/documents/presentation/DocumentMetadataDetails.js";
import { DocumentPreview } from "@/modules/documents/presentation/DocumentPreview.js";
import { DocumentRenameForm } from "@/modules/documents/presentation/DocumentRenameForm.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";

/**
 * Document metadata, request state and deletion action for one collection row.
 *
 * @remarks
 * The page owns confirmation state while the row provides its invoking action.
 *
 */
interface DocumentRowProps {
  /**
   * Validated metadata displayed for this document.
   *
   * @remarks
   * The original file name identifies its available actions.
   *
   */
  readonly item: DocumentMetadata;
  /**
   * Shared document operations and request state.
   *
   * @remarks
   * Mutation status controls each action's pending affordance.
   *
   */
  readonly library: ReturnType<typeof useDocumentLibrary>;
  /**
   * Opens confirmation while retaining the trigger for focus restoration.
   *
   * @remarks
   * The page owns dialog lifetime across collection refreshes.
   *
   */
  readonly onDelete: (
    item: DocumentMetadata,
    returnFocusRef: RefObject<HTMLButtonElement>,
  ) => void;
}

/**
 * Displays one stored document and requests its original content on activation.
 *
 * @remarks
 * The action is disabled while another download is in progress.
 *
 * @param props - Row content and document actions.
 *
 * @param props.item - Validated document metadata.
 *
 * @param props.library - Document mutation state.
 *
 * @param props.onDelete - Opens the confirmation dialog for this document.
 *
 * @returns Document metadata and available actions.
 *
 */
export function DocumentRow({ item, library, onDelete }: DocumentRowProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <div>
      <Button
        className="secondary-row"
        contentLayout="custom"
        disabled={library.download.isPending}
        onClick={() => {
          library.download.mutate(item);
        }}
        variant="ghost"
      >
        <span className="secondary-row-copy">
          <strong>{item.name}</strong>
          <small>{t("secondary:documents.reference", { id: item.id })}</small>
          <small>
            {t("secondary:documents.download", { name: item.name })}
          </small>
        </span>
      </Button>
      <DocumentMetadataDetails item={item} />
      <DocumentPreview documents={library.documents} item={item} />
      <DocumentRename item={item} library={library} />
      <DocumentRowActions item={item} library={library} onDelete={onDelete} />
    </div>
  );
}

/**
 * Presents duplicate and delete actions for one document.
 *
 * @remarks
 * The delete trigger is retained by the page while confirmation is open.
 *
 * @param props - Row identity, mutation state and deletion callback.
 *
 * @param props.item - Document receiving the available actions.
 *
 * @param props.library - Workspace operation and pending state.
 *
 * @param props.onDelete - Opens the external confirmation dialog.
 *
 * @returns Accessible document mutation buttons.
 *
 */
function DocumentRowActions({ item, library, onDelete }: DocumentRowProps) {
  const { t } = useNexSignVaultTranslation();
  const documentLabel = { name: item.name, id: item.id };
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        aria-label={t("secondary:documents.duplicateAccessible", documentLabel)}
        disabled={library.duplicate.isPending}
        onClick={() => {
          library.duplicate.mutate(item.id);
        }}
        type="button"
      >
        {t("secondary:documents.duplicate", { name: item.name })}
      </Button>
      <Button
        aria-label={t("secondary:documents.deleteAccessible", documentLabel)}
        disabled={library.remove.isPending}
        onClick={() => {
          onDelete(item, deleteButtonRef);
        }}
        ref={deleteButtonRef}
        type="button"
        variant="destructive"
      >
        {t("secondary:documents.delete")}
      </Button>
    </>
  );
}

/**
 * Toggles editing of one document and restores focus after the editor closes.
 *
 * @remarks
 * A workspace mutation prevents duplicate submissions while pending.
 *
 * @param props - Document metadata and shared operation state.
 *
 * @param props.item - Metadata being edited.
 *
 * @param props.library - Workspace document operations.
 *
 * @returns A rename action or its active editor.
 *
 */
function DocumentRename({
  item,
  library,
}: Pick<Parameters<typeof DocumentRow>[0], "item" | "library">) {
  const { t } = useNexSignVaultTranslation();
  const [isEditing, setEditing] = useState(false);
  const shouldRestoreFocus = useRef(false);
  return isEditing ? (
    <DocumentRenameForm
      item={item}
      rename={library.rename}
      onClose={() => {
        shouldRestoreFocus.current = true;
        setEditing(false);
      }}
    />
  ) : (
    <Button
      aria-label={t("secondary:documents.renameAccessible", {
        name: item.name,
        id: item.id,
      })}
      disabled={library.rename.isPending}
      ref={(button) => {
        const shouldFocus = button !== null && shouldRestoreFocus.current;
        if (shouldFocus) {
          button.focus();
          shouldRestoreFocus.current = false;
        }
      }}
      onClick={() => {
        library.rename.reset();
        setEditing(true);
      }}
      type="button"
    >
      {t("secondary:documents.rename", { name: item.name })}
    </Button>
  );
}
