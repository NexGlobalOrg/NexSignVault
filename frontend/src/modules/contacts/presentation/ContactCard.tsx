import { Button, Card, TextInput } from "@nex-ui/react";

import type { Contact } from "@nexsignvault/validation/contacts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";
import type { ContactEditState } from "@/modules/contacts/presentation/use-contact-edit.js";

/**
 * Inputs shared by a contact card and its editor.
 *
 * @remarks
 * Editor state is shared across cards to keep one selected contact.
 *
 */
interface ContactCardProps {
  /**
   * Contact displayed by the card.
   *
   * @remarks The record comes from the current collection.
   *
   */
  readonly item: Contact;
  /**
   * Workspace contact operations.
   *
   * @remarks Mutations use the application port.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Collection mutation runner.
   *
   * @remarks The runner handles failures and refresh.
   *
   */
  readonly act: ContactCollectionState["act"];
  /**
   * Shared editor state.
   *
   * @remarks Only the selected card renders editable fields.
   *
   */
  readonly edit: ContactEditState;
}

/**
 * Renders editable contact fields and save or cancel actions.
 *
 * @remarks
 * A successful update closes the editor before the collection refresh.
 *
 * @param props - Contact and shared editing dependencies.
 *
 * @param props.item - Contact being edited.
 *
 * @param props.contacts - Workspace contact operations.
 *
 * @param props.act - Mutation runner and refresh handler.
 *
 * @param props.edit - Shared editor state.
 *
 * @returns The selected contact's editor.
 *
 */
function ContactEditor({ item, contacts, act, edit }: ContactCardProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <>
      <ContactEditFields edit={edit} />
      <Button
        variant="primary"
        onClick={() =>
          void act((signal) =>
            contacts
              .update(
                item.id,
                { name: edit.name, email: edit.email, company: edit.company },
                signal,
              )
              .then((value) => {
                edit.setEditingId(null);
                return value;
              }),
          )
        }
      >
        {t("secondary:contacts.save")}
      </Button>
      <Button
        onClick={() => {
          edit.setEditingId(null);
        }}
      >
        {t("secondary:contacts.cancel")}
      </Button>
    </>
  );
}

/**
 * Inputs for the contact editor fields.
 *
 * @remarks
 * Field state is retained by the collection grid.
 *
 */
interface ContactEditFieldsProps {
  /**
   * Current editable values and setters.
   *
   * @remarks The same editor state is shared by every contact card.
   *
   */
  readonly edit: ContactEditState;
}

/**
 * Renders localized editable contact fields.
 *
 * @remarks
 * Input changes update the shared editor without submitting it.
 *
 * @param props - Shared editor field state.
 *
 * @param props.edit - Current values and setters.
 *
 * @returns The contact identity inputs.
 *
 */
function ContactEditFields({ edit }: ContactEditFieldsProps) {
  const { t } = useNexSignVaultTranslation();
  const nameLabel = t("secondary:contacts.name");
  const emailLabel = t("secondary:contacts.email");
  const companyLabel = t("secondary:contacts.company");
  return (
    <>
      <TextInput
        aria-label={nameLabel}
        placeholder={nameLabel}
        value={edit.name}
        onChange={(event) => {
          edit.setName(event.currentTarget.value);
        }}
      />
      <TextInput
        aria-label={emailLabel}
        placeholder={emailLabel}
        value={edit.email}
        onChange={(event) => {
          edit.setEmail(event.currentTarget.value);
        }}
      />
      <TextInput
        aria-label={companyLabel}
        placeholder={companyLabel}
        value={edit.company}
        onChange={(event) => {
          edit.setCompany(event.currentTarget.value);
        }}
      />
    </>
  );
}

/**
 * Displays one contact with edit, duplicate, and archive actions.
 *
 * @remarks
 * Archived contacts remain visible but cannot be archived again.
 *
 * @param props - Contact and collection operation dependencies.
 *
 * @returns A contact card with its available actions.
 *
 */
/**
 * Renders lifecycle and duplicate actions for one contact.
 *
 * @remarks
 * Archived contacts expose restore; active contacts expose archive.
 *
 * @param props - Contact and workspace operation dependencies.
 *
 * @returns Lifecycle action controls.
 *
 */
function ContactLifecycleActions(props: ContactCardProps) {
  const { item, contacts, act, edit } = props;
  const { t } = useNexSignVaultTranslation();
  const canArchive = item.status !== "archived";
  const canRestore = item.status === "archived";
  return (
    <>
      <Button
        onClick={() => {
          edit.startEditing(item);
        }}
      >
        {t("secondary:contacts.edit")}
      </Button>
      <Button
        onClick={() =>
          void act((signal) => contacts.duplicate(item.id, signal))
        }
      >
        {t("secondary:contacts.duplicate")}
      </Button>
      {canArchive ? (
        <Button
          onClick={() =>
            void act((signal) =>
              contacts.update(item.id, { status: "archived" }, signal),
            )
          }
        >
          {t("secondary:contacts.archive")}
        </Button>
      ) : null}
      {canRestore ? (
        <Button
          onClick={() =>
            void act((signal) =>
              contacts.update(item.id, { status: "active" }, signal),
            )
          }
        >
          {t("secondary:contacts.restore")}
        </Button>
      ) : null}
    </>
  );
}

/**
 * Displays one contact with editor and lifecycle controls.
 *
 * @remarks
 * Archived contacts remain visible and expose restore instead of archive.
 *
 * @param props - Contact record and workspace operation dependencies.
 *
 * @returns A contact card with available actions.
 *
 */
export function ContactCard(props: ContactCardProps) {
  const { item, edit } = props;
  const isEditing = edit.editingId === item.id;
  const hasCompany = item.company.length > 0;
  return (
    <Card className="workspace-collection-card">
      <h3>{item.name}</h3>
      <p>
        {item.email}
        {hasCompany ? ` · ${item.company}` : ""}
      </p>
      {isEditing ? <ContactEditor {...props} /> : null}
      {!isEditing ? <ContactLifecycleActions {...props} /> : null}
    </Card>
  );
}
