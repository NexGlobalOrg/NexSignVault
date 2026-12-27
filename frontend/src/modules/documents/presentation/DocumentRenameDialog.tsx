import { Button, Dialog, TextInput } from "@nex-ui/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";

import {
  documentConstraints,
  renameDocumentSchema,
  type DocumentMetadata,
} from "@nexsignvault/validation/documents";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import { DocumentError } from "@/modules/documents/presentation/DocumentError.js";
import type { useDocumentLibrary } from "@/modules/documents/presentation/use-document-library.js";

/**
 * Inputs for the dedicated document rename dialog.
 *
 * @remarks
 * The row owns dialog visibility and the workspace-scoped mutation.
 *
 */
interface DocumentRenameDialogProps {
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
   * Whether the dialog is currently visible.
   *
   * @remarks
   * Closing keeps the row unchanged until the dialog exits.
   *
   */
  readonly open: boolean;
  /**
   * Closes the dialog after success or cancellation.
   *
   * @remarks
   * The parent owns dialog visibility.
   *
   */
  readonly onClose: () => void;
  /**
   * Element receiving focus after the dialog closes.
   *
   * @remarks
   * The row supplies its contextual action menu trigger.
   *
   */
  readonly returnFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Owns validation and submission state for the rename dialog.
 *
 * @remarks
 * Invalid values are reported locally; valid ones go through the API.
 *
 * @param props - Document, mutation, dialog state and completion callback.
 *
 * @returns Input state and a submit handler.
 *
 */
function useRenameForm(props: DocumentRenameDialogProps) {
  const [name, setName] = useState(props.item.name);
  const [isInvalid, setInvalid] = useState(false);
  const isSubmitting = useRef(false);
  const isDialogOpen = props.open;

  useEffect(() => {
    if (isDialogOpen) {
      setName(props.item.name);
      setInvalid(false);
      isSubmitting.current = false;
    }
  }, [isDialogOpen, props.item.id, props.item.name]);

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
    const isAlreadySubmitting = isSubmitting.current;
    if (isAlreadySubmitting) return;
    const hasValidName = renameDocumentSchema.safeParse({ name }).success;
    if (!hasValidName) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    isSubmitting.current = true;
    props.rename.mutate(
      { documentId: props.item.id, name },
      {
        onSuccess: props.onClose,
        onSettled: () => {
          isSubmitting.current = false;
        },
      },
    );
  }
  return { name, setName, isInvalid, setInvalid, submit };
}

/**
 * Inputs for the rename dialog form fields.
 *
 * @remarks
 * Field state comes from the rename form hook.
 *
 */
interface DocumentRenameFieldsProps {
  /**
   * Document whose current name labels the input.
   *
   * @remarks
   * The label includes the current document name.
   *
   */
  readonly item: DocumentMetadata;
  /**
   * Current rename form state.
   *
   * @remarks
   * Value, validation, and submit behavior live in the hook.
   *
   */
  readonly form: ReturnType<typeof useRenameForm>;
  /**
   * Whether a rename request is pending.
   *
   * @remarks
   * Pending requests disable field editing.
   *
   */
  readonly isPending: boolean;
  /**
   * Input ref used for initial focus.
   *
   * @remarks
   * The dialog owns the input reference.
   *
   */
  readonly inputRef: RefObject<HTMLInputElement>;
  /**
   * Stable id for the validation message.
   *
   * @remarks
   * It associates the error with the input.
   *
   */
  readonly errorId: string;
  /**
   * Whether the current name is invalid.
   *
   * @remarks
   * Invalid names show an associated validation message.
   *
   */
  readonly isInvalid: boolean;
}

/**
 * Renders the document rename form with its validation message.
 *
 * @remarks
 * The form registers with the native form attribute from the footer submit
 * button.
 *
 * @param props - Document, form state, input reference and error association.
 *
 * @returns The document rename fields inside their form element.
 *
 */
function DocumentRenameFields(props: DocumentRenameFieldsProps) {
  const { t } = useNexSignVaultTranslation();
  const { form } = props;
  const hasInvalidName = props.isInvalid;
  const invalidDescription = hasInvalidName ? props.errorId : undefined;
  return (
    <form
      className="workspace-collection-form document-rename-form"
      id={`document-rename-form-${props.item.id}`}
      noValidate
      onSubmit={form.submit}
    >
      <label className="workspace-form-field">
        <span>
          {t("secondary:documents.renameName", {
            name: props.item.name,
          })}
        </span>
        <TextInput
          aria-describedby={invalidDescription}
          aria-invalid={form.isInvalid}
          disabled={props.isPending}
          maxLength={documentConstraints.maximumNameLength}
          ref={props.inputRef}
          value={form.name}
          onChange={(event) => {
            form.setName(event.target.value);
            form.setInvalid(false);
          }}
        />
      </label>
      {hasInvalidName ? (
        <p id={props.errorId} role="alert">
          {t("secondary:documents.invalidName")}
        </p>
      ) : null}
    </form>
  );
}

/**
 * Inputs for the rename dialog footer actions.
 *
 * @remarks
 * Cancel precedes the trailing primary save action.
 *
 */
interface DocumentRenameActionsProps {
  /**
   * Whether a rename request is pending.
   *
   * @remarks
   * Pending saves disable both actions.
   *
   */
  readonly isPending: boolean;
  /**
   * Form identifier targeted by the submit button.
   *
   * @remarks
   * The footer sits outside the form element.
   *
   */
  readonly formId: string;
  /**
   * Closes the dialog and resets mutation feedback.
   *
   * @remarks
   * The row owns dialog visibility.
   *
   */
  readonly onCancel: () => void;
}

/**
 * Renders the rename dialog footer actions.
 *
 * @remarks
 * Save shows the shared pending label while the request is active.
 *
 * @param props - Pending state, form identifier and cancellation callback.
 *
 * @returns The footer action controls.
 *
 */
function DocumentRenameActions(props: DocumentRenameActionsProps) {
  const { t } = useNexSignVaultTranslation();
  return (
    <>
      <Button
        disabled={props.isPending}
        onClick={props.onCancel}
        type="button"
        variant="ghost"
      >
        {t("secondary:documents.cancelRename")}
      </Button>
      <Button
        disabled={props.isPending}
        form={props.formId}
        loading={props.isPending}
        loadingLabel={t("secondary:documents.savingName")}
        type="submit"
        variant="primary"
      >
        {t("secondary:documents.saveName")}
      </Button>
    </>
  );
}

/**
 * Discards rename mutation feedback and requests dialog closure.
 *
 * @remarks
 * The row hides the dialog and restores focus to its menu trigger.
 *
 * @param props - Document rename dialog props with mutation and close callbacks.
 *
 * @returns Nothing; resets rename state and closes the dialog.
 *
 */
function closeDocumentRenameDialog(props: DocumentRenameDialogProps): void {
  props.rename.reset();
  props.onClose();
}

/**
 * Handles visible-change requests from the rename dialog.
 *
 * @remarks
 * Only closing requests discard mutation feedback and close the row dialog.
 *
 * @param nextOpen - Whether the dialog requests to stay open.
 *
 * @param props - Document rename dialog props with mutation and close callbacks.
 *
 * @returns Nothing; closing requests reset state and close the dialog.
 *
 */
function handleRenameOpenChange(
  nextOpen: boolean,
  props: DocumentRenameDialogProps,
): void {
  const isClosing = !nextOpen;
  if (isClosing) closeDocumentRenameDialog(props);
}

/**
 * Renders the dedicated dialog for renaming one document.
 *
 * @remarks
 * The current name initializes the form. Validation errors render inside the
 * form, cancellation discards changes, and a failed request keeps the dialog
 * and entered value available for retry.
 *
 * @param props - Document, mutation, visibility and completion callbacks.
 *
 * @returns A modal document rename dialog.
 *
 */
export function DocumentRenameDialog(props: DocumentRenameDialogProps) {
  const { t } = useNexSignVaultTranslation();
  const form = useRenameForm(props);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const isPending = props.rename.isPending;
  const formId = `document-rename-form-${props.item.id}`;
  const shouldFocusInput = props.open && !isPending;
  const isCloseDisabled = isPending || form.name !== props.item.name;
  const isDismissEnabled = !isCloseDisabled;
  const hasRenameError = props.rename.isError;
  const hasReturnFocusRef = props.returnFocusRef !== undefined;
  useEffect(() => {
    if (shouldFocusInput) inputRef.current?.focus();
  }, [shouldFocusInput, props.rename.isError]);
  return (
    <Dialog
      closeDisabled={isCloseDisabled}
      closeLabel={t("common:actions.close")}
      closeOnBackdrop={isDismissEnabled}
      closeOnEscape={isDismissEnabled}
      footer={
        <DocumentRenameActions
          formId={formId}
          isPending={isPending}
          onCancel={() => {
            closeDocumentRenameDialog(props);
          }}
        />
      }
      initialFocusRef={inputRef}
      onOpenChange={(nextOpen) => {
        handleRenameOpenChange(nextOpen, props);
      }}
      open={props.open}
      {...(hasReturnFocusRef ? { returnFocusRef: props.returnFocusRef } : {})}
      title={t("secondary:documents.rename")}
    >
      <DocumentRenameFields
        errorId={errorId}
        form={form}
        inputRef={inputRef}
        isInvalid={form.isInvalid}
        isPending={isPending}
        item={props.item}
      />
      {hasRenameError ? <DocumentError error={props.rename.error} /> : null}
    </Dialog>
  );
}
