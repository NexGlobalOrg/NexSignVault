import { Dialog } from "@nex-ui/react";
import { useRef, useState } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import { TemplateFormActions } from "@/modules/templates/presentation/TemplateFormActions.js";
import {
  TemplateFormFields,
  useTemplateFormValues,
} from "@/modules/templates/presentation/TemplateFormFields.js";
import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import type { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Inputs for the dedicated template editing dialog.
 *
 * @remarks
 * The card supplies the selected template record and its shared pending guard.
 *
 */
interface TemplateEditDialogProps {
  /**
   * Shared operation state for the edit dialog.
   *
   * @remarks
   * Pending state disables controls and announces saving.
   *
   */
  readonly action: ReturnType<typeof usePendingAction>;
  /**
   * Template being edited.
   *
   * @remarks
   * The dialog values initialize from this current record.
   *
   */
  readonly item: Template;
  /**
   * Current page model and localized labels.
   *
   * @remarks
   * Mutations remain behind the page model.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Whether the dialog is currently visible.
   *
   * @remarks
   * Closing keeps the record until exit motion completes.
   *
   */
  readonly open: boolean;
  /**
   * Closes the dialog without saving.
   *
   * @remarks
   * The card owns dialog lifecycle state.
   *
   */
  readonly onClose: () => void;
  /**
   * Reports completed exit motion for dialog cleanup.
   *
   * @remarks
   * The card removes its retained record after exit.
   *
   */
  readonly onExitComplete: () => void;
  /**
   * Saves valid template values and reports whether saving succeeded.
   *
   * @remarks
   * Failed saves keep the dialog open for retry.
   *
   */
  readonly onSubmit: (name: string, description: string) => Promise<boolean>;
}

/**
 * Owns derived validation, pending and save-failure state for template editing.
 *
 * @remarks
 * The hook keeps lifecycle state separate from the shared Dialog surface.
 *
 * @param props - Template record, dialog state, model and save callback.
 *
 * @returns Dialog state, values, references and submission handlers.
 *
 */
function useTemplateEditDialog(props: TemplateEditDialogProps) {
  const values = useTemplateFormValues(props.item.name, props.item.description);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [isSaveFailed, setIsSaveFailed] = useState(false);
  const isPending = props.action.pending !== null;
  const hasChanges =
    values.name !== props.item.name ||
    values.description !== props.item.description;
  const isCloseDisabled = isPending || hasChanges;
  const isDismissEnabled = !isPending && !hasChanges;
  const formId = `template-edit-form-${props.item.id}`;
  /**
   * Saves valid values and records a recoverable failure inside the dialog.
   *
   * @remarks
   * A failed save keeps entered values available for another attempt.
   *
   * @param name - Normalized submitted template name.
   *
   * @param description - Submitted template description.
   *
   * @returns Whether persistence succeeded.
   *
   */
  async function submit(name: string, description: string): Promise<boolean> {
    setIsSaveFailed(false);
    const wasSaved = await props.onSubmit(name, description);
    const didFail = !wasSaved;
    if (didFail) {
      setIsSaveFailed(true);
    }
    return wasSaved;
  }
  return {
    ...values,
    formId,
    isCloseDisabled,
    isDismissEnabled,
    isSaveFailed,
    nameInputRef,
    submit,
  };
}

/**
 * Renders the dedicated dialog for editing one template.
 *
 * @remarks
 * Current values populate the form, dirty changes block accidental dismissal,
 * validation errors render in the form, and failed saves keep the dialog open.
 *
 * @param props - Template, dialog state, model and save callbacks.
 *
 * @returns A modal template editing dialog.
 *
 */
export function TemplateEditDialog(props: TemplateEditDialogProps) {
  const dialog = useTemplateEditDialog(props);
  const isSaveFailed = dialog.isSaveFailed;
  return (
    <Dialog
      closeDisabled={dialog.isCloseDisabled}
      closeLabel={props.model.t("common:actions.close")}
      closeOnBackdrop={dialog.isDismissEnabled}
      closeOnEscape={dialog.isDismissEnabled}
      description={props.model.t("secondary:templates.editDialogDescription")}
      footer={
        <TemplateFormActions
          action={props.action}
          formId={dialog.formId}
          isNameValid={dialog.isNameValid}
          model={props.model}
          onCancel={props.onClose}
          submitLabel={props.model.t("secondary:templates.save")}
        />
      }
      initialFocusRef={dialog.nameInputRef}
      onExitComplete={props.onExitComplete}
      onOpenChange={(nextOpen) => {
        const isClosing = !nextOpen;
        if (isClosing) props.onClose();
      }}
      open={props.open}
      title={props.model.t("secondary:templates.editDialogTitle")}
    >
      <TemplateFormFields
        action={props.action}
        description={dialog.description}
        formId={dialog.formId}
        model={props.model}
        name={dialog.name}
        nameInputRef={dialog.nameInputRef}
        onDescriptionChange={dialog.setDescription}
        onNameChange={dialog.setName}
        onSubmit={dialog.submit}
      />
      {isSaveFailed ? (
        <p role="alert">{props.model.t("secondary:templates.editError")}</p>
      ) : null}
    </Dialog>
  );
}
