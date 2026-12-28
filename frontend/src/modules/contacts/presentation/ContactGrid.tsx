import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { ContactEditDialog } from "@/modules/contacts/presentation/ContactEditDialog.js";
import { ContactTable } from "@/modules/contacts/presentation/ContactTable.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";
import { useContactEdit } from "@/modules/contacts/presentation/use-contact-edit.js";

/**
 * Collection and port inputs for the contact grid.
 *
 * @remarks
 * Editing state belongs to the grid rather than individual cards.
 *
 */
interface ContactGridProps {
  /**
   * Current collection and mutation runner.
   *
   * @remarks The collection may retain items while a request is pending.
   *
   */
  readonly collection: ContactCollectionState;
  /**
   * Workspace contact operations.
   *
   * @remarks Actions reach the backend through this port.
   *
   */
  readonly contacts: ContactPort;
}

/**
 * Renders contact cards with a shared editor selection.
 *
 * @remarks
 * The editor state survives filtering even when its contact is not visible.
 *
 * @param props - Collection data and workspace contact operations.
 *
 * @param props.collection - Collection data and mutation runner.
 *
 * @param props.contacts - Workspace contact operations.
 *
 * @returns The contact card grid.
 *
 */
export function ContactGrid({ collection, contacts }: ContactGridProps) {
  const edit = useContactEdit();
  const editingItem = edit.editingItem;
  const hasEditingItem = editingItem !== null;
  return (
    <>
      <ContactTable collection={collection} contacts={contacts} edit={edit} />
      {hasEditingItem ? (
        <ContactEditDialog
          act={collection.act}
          contacts={contacts}
          edit={edit}
          item={editingItem}
          open={edit.editingId !== null}
        />
      ) : null}
    </>
  );
}
