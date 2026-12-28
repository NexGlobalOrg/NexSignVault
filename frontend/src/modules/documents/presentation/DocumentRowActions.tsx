import { DropdownMenu, type DropdownMenuItem } from "@nex-ui/react";
import { useRef, useState, type RefObject } from "react";

import type { DocumentMetadata } from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentRenameDialog } from "@/modules/documents/presentation/DocumentRenameDialog.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";

/**
 * Inputs for one document row's contextual actions.
 *
 * @remarks
 * The row supplies its menu trigger ref so deletion confirmation restores focus.
 *
 */
interface DocumentRowActionsProps {
  /**
   * Document receiving the available actions.
   *
   * @remarks
   * Its identity scopes mutation calls and accessible labels.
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
 * Per-row menu state and callbacks supplied to the action builder.
 *
 * @remarks
 * Keeping row-specific state together bounds the builder parameter list.
 *
 */
interface DocumentMenuActions {
  /**
   * Whether this document copy is currently loading.
   *
   * @remarks
   * Only the row being copied shows the duplicate pending indicator.
   *
   */
  readonly isDuplicating: boolean;
  /**
   * Trigger ref retained for deletion focus restoration.
   *
   * @remarks
   * The confirmation returns focus to this menu trigger.
   *
   */
  readonly menuTriggerRef: RefObject<HTMLButtonElement>;
  /**
   * Opens the rename dialog for this row.
   *
   * @remarks
   * The row resets prior rename feedback before opening.
   *
   */
  readonly onRename: () => void;
}

/**
 * Builds the contextual action items for one document row.
 *
 * @remarks
 * Delete is destructive and remains behind confirmation; other actions stay
 * available while their own mutation has not started.
 *
 * @param props - Row identity, mutation state and callbacks.
 *
 * @param t - Translator for localized action labels.
 *
 * @param actions - Per-row menu state and callbacks.
 *
 * @returns Menu items in display order.
 *
 */
function createDocumentMenuItems(
  props: DocumentRowActionsProps,
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
  actions: DocumentMenuActions,
): readonly DropdownMenuItem[] {
  const { item, library, onDelete } = props;
  const { isDuplicating, menuTriggerRef, onRename } = actions;
  const documentLabel = { name: item.name, id: item.id };
  return [
    {
      id: "rename",
      label: t("secondary:documents.rename"),
      accessibleLabel: t("secondary:documents.renameAccessible", documentLabel),
      icon: "pencil",
      disabled: library.rename.isPending,
      onSelect: onRename,
    },
    {
      id: "duplicate",
      label: t("secondary:documents.duplicate"),
      accessibleLabel: t(
        "secondary:documents.duplicateAccessible",
        documentLabel,
      ),
      icon: "copy",
      disabled: library.duplicate.isPending,
      loading: isDuplicating,
      loadingLabel: t("secondary:documents.duplicating"),
      onSelect: () => {
        library.duplicate.mutate(item.id);
      },
    },
    {
      id: "delete",
      label: t("secondary:documents.delete"),
      accessibleLabel: t("secondary:documents.deleteAccessible", documentLabel),
      icon: "trash",
      disabled: library.remove.isPending,
      onSelect: () => {
        onDelete(item, menuTriggerRef);
      },
      variant: "destructive",
    },
  ];
}

/**
 * Renders the contextual actions and rename dialog for one document row.
 *
 * @remarks
 * Rename state is local to this row; successful renames close the dialog and
 * refresh the collection through the shared document mutation.
 *
 * @param props - Document identity, mutation state and deletion callback.
 *
 * @param props.item - Document receiving the available row actions.
 *
 * @param props.library - Shared document operations and mutation state.
 *
 * @param props.onDelete - Opens deletion confirmation with the trigger ref.
 *
 * @returns A contextual menu trigger and its rename dialog.
 *
 */
export function DocumentRowActions({
  item,
  library,
  onDelete,
}: DocumentRowActionsProps) {
  const { t } = useNexSignVaultTranslation();
  const [isRenaming, setIsRenaming] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const isDuplicating =
    library.duplicate.isPending && library.duplicate.variables === item.id;
  const documentLabel = { name: item.name, id: item.id };
  /**
   * Opens the rename dialog after clearing prior mutation feedback.
   *
   * @remarks
   * Resetting the mutation prevents stale errors from a previous rename.
   *
   * @returns Nothing; opens this row's rename dialog.
   *
   */
  const startRenaming = () => {
    library.rename.reset();
    setIsRenaming(true);
  };
  const items = createDocumentMenuItems({ item, library, onDelete }, t, {
    isDuplicating,
    menuTriggerRef,
    onRename: startRenaming,
  });
  return (
    <>
      <DropdownMenu
        items={items}
        triggerLabel={t("secondary:documents.actionsAccessible", documentLabel)}
        triggerRef={menuTriggerRef}
      />
      <DocumentRenameDialog
        item={item}
        onClose={() => {
          setIsRenaming(false);
        }}
        open={isRenaming}
        rename={library.rename}
        returnFocusRef={menuTriggerRef}
      />
    </>
  );
}
