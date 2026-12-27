import { Button } from "@nex-ui/react";

import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import type { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Inputs for a template form's primary and cancel actions.
 *
 * @remarks The page model supplies localized labels and pending state.
 *
 */
interface TemplateFormActionsProps {
  /**
   * Current page model and localized labels.
   *
   * @remarks Template mutations remain owned by the page model.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Shared form operation state.
   *
   * @remarks It disables duplicate submissions while pending.
   *
   */
  readonly action: ReturnType<typeof usePendingAction>;
  /**
   * Whether the normalized template name is valid.
   *
   * @remarks Invalid names disable the primary action.
   *
   */
  readonly isNameValid: boolean;
  /**
   * Localized submit label for the form mode.
   *
   * @remarks Create and edit forms supply different copy.
   *
   */
  readonly submitLabel: string;
  /**
   * Closes the form without submitting.
   *
   * @remarks The page owns whether the form or editor is visible.
   *
   */
  readonly onCancel: () => void;
  /**
   * Optional form identifier when the submit action is rendered outside its form.
   *
   * @remarks
   * Dialog footer actions reference the body form through this identifier.
   *
   */
  readonly formId?: string;
}

/**
 * Renders the template form's save and cancel controls.
 *
 * @remarks The primary action is disabled until the name is valid.
 *
 * @param props - Page model, operation state, and callbacks.
 *
 * @param props.model - Localized template page model.
 *
 * @param props.action - Pending state for the form operation.
 *
 * @param props.isNameValid - Whether submission can proceed.
 *
 * @param props.submitLabel - Localized submit text.
 *
 * @param props.onCancel - Closes the form without saving.
 *
 * @returns A consistently grouped template action row.
 *
 */
export function TemplateFormActions(props: TemplateFormActionsProps) {
  return (
    <div className="workspace-collection-actions">
      <Button
        disabled={props.action.pending !== null}
        onClick={props.onCancel}
        type="button"
        variant="ghost"
      >
        {props.model.t("secondary:templates.cancel")}
      </Button>
      <Button
        disabled={!props.isNameValid}
        form={props.formId}
        loading={props.action.pending === "save"}
        loadingLabel={props.model.t("secondary:templates.saving")}
        type="submit"
        variant="primary"
      >
        {props.submitLabel}
      </Button>
    </div>
  );
}
