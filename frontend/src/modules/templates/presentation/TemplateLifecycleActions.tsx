import { Button, DropdownMenu, type DropdownMenuItem } from "@nex-ui/react";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import type { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Inputs for a template's status action and contextual lifecycle menu.
 *
 * @remarks Pending state is scoped to the current template card.
 *
 */
interface TemplateLifecycleActionsProps {
  /**
   * Template whose status determines the actions.
   *
   * @remarks Draft and published records expose status actions.
   *
   */
  readonly item: Template;
  /**
   * Localized actions and application-port callbacks.
   *
   * @remarks Mutations use the collection's application boundary.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Guard shared by this record's asynchronous actions.
   *
   * @remarks The same hook instance also protects editing.
   *
   */
  readonly action: ReturnType<typeof usePendingAction>;
  /**
   * Opens this template's inline edit form.
   *
   * @remarks The page-level card owns editor visibility.
   *
   */
  readonly onEdit: () => void;
}

/**
 * Builds the contextual lifecycle menu items for one template.
 *
 * @remarks
 * Archived templates omit the archive action; edit remains available.
 *
 * @param props - Template details, callbacks and pending state.
 *
 * @returns Template lifecycle menu items in display order.
 *
 */
function createTemplateLifecycleItems(
  props: TemplateLifecycleActionsProps,
): readonly DropdownMenuItem[] {
  const { action, item, model, onEdit } = props;
  const isPending = action.pending !== null;
  const isArchivable = item.status !== "archived";
  return [
    {
      id: "edit",
      label: model.t("secondary:templates.edit"),
      icon: "pencil",
      disabled: isPending,
      onSelect: onEdit,
    },
    {
      id: "duplicate",
      label: model.t("secondary:templates.duplicate"),
      icon: "copy",
      disabled: isPending,
      loading: action.pending === "duplicate",
      loadingLabel: model.t("secondary:templates.duplicating"),
      onSelect: () => {
        void action.run("duplicate", () => model.duplicateTemplate(item.id));
      },
    },
    ...(isArchivable
      ? [
          {
            id: "archive",
            label: model.t("secondary:templates.archive"),
            icon: "archive",
            disabled: isPending,
            loading: action.pending === "archive",
            loadingLabel: model.t("secondary:templates.archiving"),
            onSelect: () => {
              void action.run("archive", () => model.archiveTemplate(item.id));
            },
          } satisfies DropdownMenuItem,
        ]
      : []),
  ];
}

/**
 * Renders the visible primary status action and contextual lifecycle menu.
 *
 * @remarks
 * Publish/use stays directly visible when justified; edit, duplicate and
 * archive live in the three-dot action menu.
 *
 * @param props - Template details, page callbacks and pending state.
 *
 * @param props.item - Template whose status controls available actions.
 *
 * @param props.model - Localized lifecycle callbacks.
 *
 * @param props.action - Per-record pending action guard.
 *
 * @param props.onEdit - Opens the template edit form.
 *
 * @returns Status-specific primary action and contextual action menu.
 *
 */
export function TemplateLifecycleActions(props: TemplateLifecycleActionsProps) {
  const { item, model } = props;
  const items = createTemplateLifecycleItems(props);
  return (
    <>
      <TemplateStatusAction {...props} />
      <DropdownMenu
        items={items}
        triggerLabel={model.t("secondary:templates.actionsAccessible", {
          name: item.name,
        })}
      />
    </>
  );
}

/**
 * Renders the publish or use action allowed by the template status.
 *
 * @param props - Template details, page callbacks and pending state.
 *
 * @remarks Publishing is available only for drafts.
 *
 * @param props.item - Template whose status controls the action.
 *
 * @param props.model - Localized lifecycle callbacks.
 *
 * @param props.action - Per-record pending action guard.
 *
 * @returns A status-specific action or nothing.
 *
 */
function TemplateStatusAction(props: TemplateLifecycleActionsProps) {
  const { action, item, model } = props;
  const isPending = action.pending !== null;
  const isDraft = item.status === "draft";
  const isPublished = item.status === "published";
  if (isDraft) {
    return (
      <Button
        disabled={isPending}
        loading={action.pending === "publish"}
        loadingLabel={model.t("secondary:templates.publishing")}
        variant="primary"
        onClick={() => {
          void action.run("publish", () => model.publishTemplate(item.id));
        }}
      >
        {model.t("secondary:templates.publish")}
      </Button>
    );
  }
  if (!isPublished) return null;
  return (
    <Button
      disabled={isPending}
      onClick={() => {
        model.useTemplate(item.id);
      }}
      variant="primary"
    >
      {model.t("secondary:templates.use")}
    </Button>
  );
}
