import { Button, Card, PageHeader, TextInput } from "@nex-ui/react";
import { useState } from "react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";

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
    const hasName = name.trim().length > 0;
    const hasEmail = email.trim().length > 0;
    const hasRequiredValues = hasName && hasEmail;
    if (!hasRequiredValues) return;
    void act(async (signal) => {
      const result = await contacts.create(
        { name: name.trim(), email: email.trim(), company },
        signal,
      );
      setIsCreating(false);
      setName("");
      setEmail("");
      setCompany("");
      return result;
    });
  }
  return {
    isCreating,
    setIsCreating,
    name,
    setName,
    email,
    setEmail,
    company,
    setCompany,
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
  const isCreating = form.isCreating;
  return (
    <>
      <PageHeader
        eyebrow={t("secondary:contacts.eyebrow")}
        title={t("secondary:contacts.title")}
        description={t("secondary:contacts.description")}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              form.setIsCreating((value) => !value);
            }}
          >
            {t("secondary:contacts.primaryAction")}
          </Button>
        }
      />
      {isCreating && <ContactCreateForm form={form} />}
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
}

/**
 * Renders contact creation fields and actions.
 *
 * @remarks
 * Values are retained by the parent when the form is closed.
 *
 * @param props - Creation form state.
 *
 * @param props.form - Current field values and callbacks.
 *
 * @returns The contact creation form.
 *
 */
function ContactCreateForm({ form }: ContactCreateFormProps) {
  const { t } = useNexSignVaultTranslation();
  const nameLabel = t("secondary:contacts.name");
  const emailLabel = t("secondary:contacts.email");
  const companyLabel = t("secondary:contacts.company");
  return (
    <Card className="workspace-collection-form">
      <TextInput
        aria-label={nameLabel}
        placeholder={nameLabel}
        value={form.name}
        onChange={(event) => {
          form.setName(event.currentTarget.value);
        }}
      />
      <TextInput
        aria-label={emailLabel}
        placeholder={emailLabel}
        value={form.email}
        onChange={(event) => {
          form.setEmail(event.currentTarget.value);
        }}
      />
      <TextInput
        aria-label={companyLabel}
        placeholder={companyLabel}
        value={form.company}
        onChange={(event) => {
          form.setCompany(event.currentTarget.value);
        }}
      />
      <Button onClick={form.createContact} variant="primary">
        {t("secondary:contacts.create")}
      </Button>
      <Button
        onClick={() => {
          form.setIsCreating(false);
        }}
      >
        {t("secondary:contacts.cancel")}
      </Button>
    </Card>
  );
}
