import { Button, DropdownMenu, type DropdownMenuItem } from "@nex-ui/react";

import type { Contact } from "@nexsignvault/validation/contacts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";
import type { ContactEditState } from "@/modules/contacts/presentation/use-contact-edit.js";
import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Inputs shared by a contact row action cell and its editor.
 *
 * @remarks
 * Editor state is shared across rows to keep one selected contact.
 *
 */
interface ContactRowActionsProps {
  /**
   * Contact displayed by the row.
   *
   * @remarks
   * The record comes from the current collection.
   *
   */
  readonly item: Contact;
  /**
   * Workspace contact operations.
   *
   * @remarks
   * Mutations use the application port.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Collection mutation runner.
   *
   * @remarks
   * The runner handles failures and refresh.
   *
   */
  readonly act: ContactCollectionState["act"];
  /**
   * Shared editor state.
   *
   * @remarks
   * Only the selected contact renders the edit dialog.
   *
   */
  readonly edit: ContactEditState;
}

/**
 * Builds the contextual menu actions for one contact row.
 *
 * @remarks
 * Archived contacts expose restore; active contacts expose archive.
 *
 * @param props - Contact and workspace operation dependencies.
 *
 * @param action - Pending action guard shared by the row.
 *
 * @param t - Translator for localized action labels.
 *
 * @returns Duplicate and status action menu items.
 *
 */
function createContactLifecycleItems(
  props: ContactRowActionsProps,
  action: ReturnType<typeof usePendingAction>,
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
): readonly DropdownMenuItem[] {
  const { item } = props;
  const isPending = action.pending !== null;
  const isArchived = item.status === "archived";
  const status = isArchived ? "active" : "archived";
  const statusKey = isArchived ? "restore" : "archive";
  const statusLabel = isArchived
    ? t("secondary:contacts.restore")
    : t("secondary:contacts.archive");
  return [
    {
      id: "duplicate",
      label: t("secondary:contacts.duplicate"),
      icon: "copy",
      disabled: isPending,
      loading: action.pending === "duplicate",
      loadingLabel: t("secondary:contacts.duplicating"),
      onSelect: () => {
        void action.run("duplicate", () =>
          props.act((signal) => props.contacts.duplicate(item.id, signal)),
        );
      },
    },
    {
      id: statusKey,
      label: statusLabel,
      icon: isArchived ? "archive-restore" : "archive",
      disabled: isPending,
      loading: action.pending === statusKey,
      loadingLabel: t("secondary:contacts.updating"),
      onSelect: () => {
        void action.run(statusKey, () =>
          props.act((signal) =>
            props.contacts.update(item.id, { status }, signal),
          ),
        );
      },
    },
  ];
}

/**
 * Renders the edit control and contextual menu for one contact row.
 *
 * @remarks
 * Edit opens the dedicated contact dialog; duplicate and archive or restore
 * actions live in the contextual menu.
 *
 * @param props - Contact and workspace operation dependencies.
 *
 * @returns Primary edit control and contextual action menu.
 *
 */
export function ContactRowActions(props: ContactRowActionsProps) {
  const { item, edit } = props;
  const { t } = useNexSignVaultTranslation();
  const action = usePendingAction();
  const isPending = action.pending !== null;
  const items = createContactLifecycleItems(props, action, t);
  return (
    <div className="workspace-collection-actions entity-row-actions">
      <Button
        disabled={isPending || edit.action.pending !== null}
        variant="ghost"
        onClick={() => {
          edit.startEditing(item);
        }}
      >
        {t("secondary:contacts.edit")}
      </Button>
      <DropdownMenu
        items={items}
        triggerLabel={t("secondary:contacts.actionsAccessible", {
          name: item.name,
        })}
      />
    </div>
  );
}
