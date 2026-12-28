import { Button, Dialog, PageHeader, TextInput } from "@nex-ui/react";
import { useRef, useState, type RefObject } from "react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";
import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Identifier connecting the contact fields to the dialog footer submit action.
 *
 * @remarks
 * Footer actions sit outside the form element and use the native form attribute.
 *
 */
const CONTACT_CREATE_FORM_ID = "contact-create-form";

/**
 * Dependencies for the contact creation section.
 *
 * @remarks
 * The collection runner owns mutation feedback and refresh.
 *
 */
interface ContactCreateProps {
  /**
   * Contact operations for the current workspace.
   *
   * @remarks Creation goes through the application port.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Mutation runner for the current collection.
   *
   * @remarks It retains failures in the page feedback.
   *
   */
  readonly act: ContactCollectionState["act"];
}

/**
 * Manages persistent create-form state and its port operation.
 *
 * @remarks
 * Hiding the form retains its values; successful creation clears them.
 *
 * @param props - Contact port and collection mutation runner.
 *
 * @param props.contacts - Workspace contact operations.
 *
 * @param props.act - Mutation runner and refresh handler.
 *
 * @returns Field values and callbacks for the create section.
 *
 */
function useContactCreate({ contacts, act }: ContactCreateProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const action = usePendingAction();
  const hasRequiredValues = name.trim().length > 0 && email.trim().length > 0;

  /**
   * Submits required contact values through the collection runner.
   *
   * @remarks
   * Name and email are trimmed; successful creation closes and resets the form.
   *
   * @returns The mutation runs asynchronously when required values are present.
   *
   */
  function createContact() {
    if (!hasRequiredValues) return;
    void action.run("create", () =>
      act(async (signal) => {
        const result = await contacts.create(
          { name: name.trim(), email: email.trim(), company },
          signal,
        );
        setIsCreating(false);
        setName("");
        setEmail("");
        setCompany("");
        return result;
      }),
    );
  }
  return {
    isCreating,
    isPending: action.pending !== null,
    setIsCreating,
    name,
    setName,
    email,
    setEmail,
    company,
    setCompany,
    canCreate: hasRequiredValues,
    createContact,
  };
}

/**
 * Renders the page heading and persistent create-form state.
 *
 * @remarks
 * Hiding the form retains its values; successful creation clears them.
 *
 * @param props - Contact port and collection mutation runner.
 *
 * @returns The heading and optional create form.
 *
 */
export function ContactCreate(props: ContactCreateProps) {
  const { t } = useNexSignVaultTranslation();
  const form = useContactCreate(props);
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <PageHeader
        title={t("secondary:contacts.title")}
        description={t("secondary:contacts.description")}
        actions={
          <Button
            disabled={form.isPending}
            ref={createButtonRef}
            variant="primary"
            onClick={() => {
              form.setIsCreating((value) => !value);
            }}
          >
            {t("secondary:contacts.primaryAction")}
          </Button>
        }
      />
      <Dialog
        closeDisabled={form.isPending}
        closeLabel={t("common:actions.close")}
        closeOnBackdrop={!form.isPending}
        closeOnEscape={!form.isPending}
        description={t("secondary:contacts.createDialogDescription")}
        footer={<ContactCreateActions form={form} />}
        initialFocusRef={nameInputRef}
        open={form.isCreating}
        onOpenChange={form.setIsCreating}
        returnFocusRef={createButtonRef}
        title={t("secondary:contacts.createDialogTitle")}
      >
        <ContactCreateForm form={form} nameInputRef={nameInputRef} />
      </Dialog>
    </>
  );
}

/**
 * Inputs for the contact creation form.
 *
 * @remarks
 * The owner retains this state when the form is hidden.
 *
 */
interface ContactCreateFormProps {
  /**
   * Current field values and creation callbacks.
   *
   * @remarks The state is owned by the creation section.
   *
   */
  readonly form: ReturnType<typeof useContactCreate>;
  /**
   * Reference to the first contact field for initial dialog focus.
   *
   * @remarks
   * The owning creation section supplies the ref used by the dialog.
   *
   */
  readonly nameInputRef?: RefObject<HTMLInputElement> | undefined;
}

/**
 * Renders the contact creation inputs.
 *
 * @param props - Current contact creation form values.
 *
 * @remarks Field values remain owned by the parent form state.
 *
 * @param props.form - Current field values and callbacks.
 *
 * @param props.nameInputRef - Reference to the first field for initial focus.
 *
 * @returns Contact name, email and company fields.
 *
 */
function ContactCreateFields({ form, nameInputRef }: ContactCreateFormProps) {
  const { t } = useNexSignVaultTranslation();
  const nameLabel = t("secondary:contacts.name");
  const emailLabel = t("secondary:contacts.email");
  const companyLabel = t("secondary:contacts.company");
  return (
    <>
      <label className="workspace-form-field">
        <span>{nameLabel}</span>
        <TextInput
          disabled={form.isPending}
          ref={nameInputRef}
          value={form.name}
          onChange={(event) => {
            form.setName(event.currentTarget.value);
          }}
        />
      </label>
      <label className="workspace-form-field">
        <span>{emailLabel}</span>
        <TextInput
          disabled={form.isPending}
          value={form.email}
          onChange={(event) => {
            form.setEmail(event.currentTarget.value);
          }}
        />
      </label>
      <label className="workspace-form-field">
        <span>{companyLabel}</span>
        <TextInput
          disabled={form.isPending}
          value={form.company}
          onChange={(event) => {
            form.setCompany(event.currentTarget.value);
          }}
        />
      </label>
    </>
  );
}

/**
 * Renders contact creation form fields.
 *
 * @remarks Values are retained by the parent when the form is closed.
 *
 * @param props - Creation form state and initial focus reference.
 *
 * @param props.form - Current field values and callbacks.
 *
 * @param props.nameInputRef - Reference to the first field for initial focus.
 *
 * @returns The contact creation form fields.
 *
 */
function ContactCreateForm({ form, nameInputRef }: ContactCreateFormProps) {
  return (
    <form
      className="workspace-collection-form"
      id={CONTACT_CREATE_FORM_ID}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.createContact();
      }}
    >
      <ContactCreateFields form={form} nameInputRef={nameInputRef} />
    </form>
  );
}

/**
 * Renders contact creation footer actions.
 *
 * @remarks
 * Cancel stays subordinate and precedes the trailing primary submit action.
 *
 * @param props - Creation form state.
 *
 * @param props.form - Current field values and callbacks.
 *
 * @returns The dialog footer action controls.
 *
 */
function ContactCreateActions({ form }: ContactCreateFormProps) {
  const { t } = useNexSignVaultTranslation();
  const isCreateDisabled = !form.canCreate || form.isPending;
  return (
    <>
      <Button
        disabled={form.isPending}
        onClick={() => {
          form.setIsCreating(false);
        }}
        type="button"
        variant="ghost"
      >
        {t("secondary:contacts.cancel")}
      </Button>
      <Button
        disabled={isCreateDisabled}
        form={CONTACT_CREATE_FORM_ID}
        loading={form.isPending}
        loadingLabel={t("secondary:contacts.creating")}
        type="submit"
        variant="primary"
      >
        {t("secondary:contacts.create")}
      </Button>
    </>
  );
}
