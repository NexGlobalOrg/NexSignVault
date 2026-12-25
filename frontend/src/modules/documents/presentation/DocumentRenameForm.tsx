import { Button, TextInput } from "@nex-ui/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import {
  documentConstraints,
  renameDocumentSchema,
  type DocumentMetadata,
} from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";

/**
 * Inputs for editing one document name.
 *
 * @remarks
 * The parent owns visibility and the workspace-scoped mutation.
 *
 */
interface DocumentRenameFormProps {
  /**
   * Document whose current name initializes the editor.
   *
   * @remarks
   * Its identifier scopes the update request.
   *
   */
  readonly item: DocumentMetadata;
  /**
   * Mutation used to persist the replacement name.
   *
   * @remarks
   * Pending saves disable editing and cancellation.
   *
   */
  readonly rename: ReturnType<typeof useDocumentLibrary>["rename"];
  /**
   * Closes the editor after success or cancellation.
   *
   * @remarks
   * The parent owns editor visibility.
   *
   * @returns The form is closed.
   *
   */
  readonly onClose: () => void;
}

/**
 * Owns validation and submission state for the name editor.
 *
 * @remarks
 * Invalid values are reported locally; valid ones go through the API.
 *
 * @param props - Document, mutation, and completion callback.
 *
 * @returns Input state and a submit handler.
 *
 */
function useRenameForm(props: DocumentRenameFormProps) {
  const [name, setName] = useState(props.item.name);
  const [isInvalid, setInvalid] = useState(false);

  /**
   * Submits only names accepted by the shared validation schema.
   *
   * @remarks
   * Failed requests leave the editor open for correction or retry.
   *
   * @param event - React form submission event.
   *
   * @returns The request starts or a local validation error is displayed.
   *
   */
  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const hasValidName = renameDocumentSchema.safeParse({ name }).success;
    if (!hasValidName) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    props.rename.mutate(
      { documentId: props.item.id, name },
      { onSuccess: props.onClose },
    );
  }
  return { name, setName, isInvalid, setInvalid, submit };
}

/**
 * Collects a replacement name through a labelled, keyboard-operable form.
 *
 * @remarks
 * The editor stays open when validation or persistence fails.
 *
 * @param props - Document, mutation, and completion callback.
 *
 * @returns The name editor and its save and cancel controls.
 *
 */
export function DocumentRenameForm(props: DocumentRenameFormProps) {
  const { t } = useNexSignVaultTranslation();
  const form = useRenameForm(props);
  const isInvalid = form.isInvalid;
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const isPending = props.rename.isPending;
  const isRenameError = props.rename.isError;
  useEffect(() => {
    if (!isPending) inputRef.current?.focus();
  }, [isPending, isRenameError]);
  return (
    <form noValidate onSubmit={form.submit}>
      <TextInput
        aria-label={t("secondary:documents.renameName", {
          name: props.item.name,
        })}
        aria-invalid={form.isInvalid}
        aria-describedby={isInvalid ? errorId : undefined}
        disabled={props.rename.isPending}
        maxLength={documentConstraints.maximumNameLength}
        ref={inputRef}
        value={form.name}
        onChange={(event) => {
          form.setName(event.target.value);
          form.setInvalid(false);
        }}
      />
      {isInvalid && (
        <p id={errorId} role="alert">
          {t("secondary:documents.invalidName")}
        </p>
      )}
      <Button disabled={props.rename.isPending} type="submit">
        {t("secondary:documents.saveName")}
      </Button>
      <Button
        disabled={props.rename.isPending}
        onClick={() => {
          props.rename.reset();
          props.onClose();
        }}
        type="button"
      >
        {t("secondary:documents.cancelRename")}
      </Button>
    </form>
  );
}
