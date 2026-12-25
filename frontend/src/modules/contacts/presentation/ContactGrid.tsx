import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { ContactCard } from "@/modules/contacts/presentation/ContactCard.js";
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
  return (
    <div className="workspace-collection-grid">
      {collection.items.map((item) => (
        <ContactCard
          key={item.id}
          item={item}
          contacts={contacts}
          act={collection.act}
          edit={edit}
        />
      ))}
    </div>
  );
}
