import { AlertDialog } from "@nex-ui/react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";

import type { RefObject } from "react";

/**
 * Document and action target retained while the confirmation is open.
 *
 * @remarks
 * The invoking button restores focus after cancellation.
 *
 */
export interface DocumentDeleteRequest {
  /**
   * Validated document selected for permanent deletion.
   *
   * @remarks
   * Its name is used in the localized confirmation copy.
   *
   */
  readonly item: DocumentMetadata;
  /**
   * Button that opened the destructive confirmation.
   *
   * @remarks
   * A stable collection fallback is used after successful deletion.
   *
   */
  readonly returnFocusRef: RefObject<HTMLButtonElement>;
}

/**
 * Presents the localized confirmation and pending state for document deletion.
 *
 * @remarks
 * The caller owns request lifetime so the dialog can finish its exit motion
 * even when a successful collection refresh removes the original row.
 *
 * @param props - Confirmation state and callbacks.
 *
 * @param props.request - Selected document or null after the exit transition.
 *
 * @param props.open - Whether the alert dialog is visible.
 *
 * @param props.loading - Whether the delete request is pending.
 *
 * @param props.returnFocusRef - Trigger or collection fallback for focus.
 *
 * @param props.onConfirm - Callback that submits the selected document ID.
 *
 * @param props.onOpenChange - Callback for Escape and cancel actions.
 *
 * @param props.onExitComplete - Callback after the close motion completes.
 *
 * @returns A Nex UI alert dialog with destructive confirmation.
 *
 */
export function DocumentDeleteConfirmation({
  request,
  open,
  loading,
  returnFocusRef,
  onConfirm,
  onOpenChange,
  onExitComplete,
}: {
  /**
   * Selected document retained through the exit animation.
   *
   * @remarks
   * Null indicates there is no active confirmation.
   *
   */
  readonly request: DocumentDeleteRequest | null;
  /**
   * Visibility state owned by the document collection.
   *
   * @remarks
   * The Nex UI dialog remains mounted while closing.
   *
   */
  readonly open: boolean;
  /**
   * Whether the request is pending.
   *
   * @remarks
   * Pending state disables duplicate confirmation.
   *
   */
  readonly loading: boolean;
  /**
   * Button or collection element that receives focus after closing.
   *
   * @remarks
   * Successful deletion selects the stable collection fallback.
   *
   */
  readonly returnFocusRef: RefObject<HTMLElement>;
  /**
   * Submits the selected document for deletion.
   *
   * @remarks
   * The collection handles invalidation and success behavior.
   *
   */
  readonly onConfirm: (documentId: string) => void;
  /**
   * Updates caller-owned visibility for cancellation or Escape.
   *
   * @remarks
   * The selected document remains until exit motion completes.
   *
   */
  readonly onOpenChange: (open: boolean) => void;
  /**
   * Clears the selection after exit motion completes.
   *
   * @remarks
   * Retaining it until then preserves the dialog's accessible name.
   *
   */
  readonly onExitComplete: () => void;
}) {
  const { t } = useNexSignVaultTranslation();
  const isSelected = request !== null;
  return (
    <AlertDialog
      cancelLabel={t("secondary:documents.cancelDelete")}
      confirmLabel={t("secondary:documents.confirmDelete")}
      confirmLoading={loading}
      confirmLoadingLabel={t("secondary:documents.deleting")}
      description={
        isSelected
          ? t("secondary:documents.deleteConfirmDescription", {
              name: request.item.name,
            })
          : undefined
      }
      destructive
      onConfirm={() => {
        if (isSelected) onConfirm(request.item.id);
      }}
      onExitComplete={onExitComplete}
      onOpenChange={onOpenChange}
      open={open}
      returnFocusRef={returnFocusRef}
      title={
        isSelected
          ? t("secondary:documents.deleteConfirmTitle", {
              name: request.item.name,
            })
          : undefined
      }
    />
  );
}
