import { Button, Card, EmptyState, PageHeader, TextInput } from "@nex-ui/react";
import { useState } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import { WorkspaceCollectionSkeleton } from "@/shared/components/WorkspaceCollectionSkeleton.js";

/**
 * Inputs for a template metadata form.
 *
 * @remarks
 * The page model supplies localized labels and application-port mutations.
 *
 */
interface TemplateFormProps {
  /**
   * Current page data and localized field labels.
   *
   * @remarks The model also supplies the application mutation boundary.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Initial name shown when editing an existing template.
   *
   * @remarks New-template forms pass an empty initial value.
   *
   */
  readonly initialName: string;
  /**
   * Initial description shown when editing an existing template.
   *
   * @remarks New-template forms pass an empty initial value.
   *
   */
  readonly initialDescription: string;
  /**
   * Localized action label for this form's submission.
   *
   * @remarks Create and edit forms supply different translation keys.
   *
   */
  readonly submitLabel: string;
  /**
   * Saves valid form values and reports whether persistence succeeded.
   *
   * @remarks A false result keeps the form mounted for correction.
   *
   */
  readonly onSubmit: (name: string, description: string) => Promise<boolean>;
  /**
   * Closes the form without submitting.
   *
   * @remarks The page owns whether the form or editor is visible.
   *
   */
  readonly onCancel: () => void;
}

/**
 * Renders template name and description controls.
 *
 * @remarks
 * Empty names cannot be submitted; a failed save retains the entered values.
 *
 * @param props - Page model, initial values, and form callbacks.
 *
 * @returns A template form inside the shared card surface.
 *
 */
function TemplateForm(props: TemplateFormProps) {
  const [name, setName] = useState(props.initialName);
  const [description, setDescription] = useState(props.initialDescription);
  const normalizedName = name.trim();
  const isNameValid = normalizedName.length > 0;
  /**
   * Starts submission only when the name contains non-whitespace text.
   *
   * @remarks
   * The caller owns persistence and exposes any request failure.
   *
   * @returns No request is made for an invalid name.
   *
   */
  const submit = () => {
    if (isNameValid) {
      void props.onSubmit(normalizedName, description);
    }
  };
  return (
    <>
      <TextInput
        aria-label={props.model.labels.nameLabel}
        placeholder={props.model.labels.nameLabel}
        value={name}
        onChange={(event) => {
          setName(event.currentTarget.value);
        }}
      />
      <TextInput
        aria-label={props.model.labels.descriptionLabel}
        placeholder={props.model.labels.descriptionLabel}
        value={description}
        onChange={(event) => {
          setDescription(event.currentTarget.value);
        }}
      />
      <Button disabled={!isNameValid} onClick={submit} variant="primary">
        {props.submitLabel}
      </Button>
      <Button onClick={props.onCancel}>
        {props.model.t("secondary:templates.cancel")}
      </Button>
    </>
  );
}

/**
 * Inputs for one template card.
 *
 * @remarks
 * The model provides all localized actions and the mutation operations.
 *
 */
interface TemplateCardProps {
  /**
   * Template record displayed and edited by the card.
   *
   * @remarks Only this record's status determines whether archive is available.
   *
   */
  readonly item: Template;
  /**
   * Current collection model and mutation actions.
   *
   * @remarks Operations go through the feature application port.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Inputs for a template card's editing and lifecycle actions.
 *
 * @remarks
 * Callbacks are supplied by the card so its form can retain local state.
 *
 */
interface TemplateCardActionsProps {
  /**
   * Template record whose actions are displayed.
   *
   * @remarks Its lifecycle status determines whether archiving is available.
   *
   */
  readonly item: Template;
  /**
   * Current collection model and mutation actions.
   *
   * @remarks Operations go through the feature application port.
   *
   */
  readonly model: TemplatePageModel;
  /**
   * Whether the card is currently showing its edit form.
   *
   * @remarks The state is local to this one template card.
   *
   */
  readonly isEditing: boolean;
  /**
   * Opens the card's editing controls.
   *
   * @remarks The card initializes its form from the selected record.
   *
   */
  readonly onEdit: () => void;
  /**
   * Persists edited values and indicates whether saving succeeded.
   *
   * @remarks Failed saves leave the editor mounted for retry.
   *
   */
  readonly onSave: (name: string, description: string) => Promise<boolean>;
}

/**
 * Renders edit, duplicate, and archive controls for one template.
 *
 * @remarks
 * The archive action is omitted for records that are already archived.
 *
 * @param props - Template details, page actions, and local editor state.
 *
 * @returns Actions applicable to the selected template.
 *
 */
/**
 * Renders lifecycle actions valid for one template status.
 *
 * @remarks
 * Publishing, reuse, duplication and archival remain contract-backed.
 *
 * @param props - Template record and page lifecycle callbacks.
 *
 * @param props.item - Template record whose status determines actions.
 *
 * @param props.model - Page lifecycle callbacks and localized labels.
 *
 * @returns Status-appropriate lifecycle buttons.
 *
 */
function TemplateLifecycleActions({
  item,
  model,
}: Pick<TemplateCardActionsProps, "item" | "model">) {
  const canArchive = item.status !== "archived";
  const isDraft = item.status === "draft";
  const isPublished = item.status === "published";
  return (
    <>
      {isDraft ? (
        <Button
          onClick={() => {
            model.publishTemplate(item.id);
          }}
        >
          {model.t("secondary:templates.publish")}
        </Button>
      ) : null}
      {isPublished ? (
        <Button
          onClick={() => {
            model.useTemplate(item.id);
          }}
        >
          {model.t("secondary:templates.use")}
        </Button>
      ) : null}
      <Button
        onClick={() => {
          model.duplicateTemplate(item.id);
        }}
      >
        {model.t("secondary:templates.duplicate")}
      </Button>
      {canArchive ? (
        <Button
          onClick={() => {
            model.archiveTemplate(item.id);
          }}
        >
          {model.t("secondary:templates.archive")}
        </Button>
      ) : null}
    </>
  );
}

/**
 * Composes editing and lifecycle controls for one template card.
 *
 * @remarks
 * Failed saves leave the editor mounted; lifecycle actions refresh data.
 *
 * @param props - Template record, editor state and callbacks.
 *
 * @returns Card edit and lifecycle controls.
 *
 */
function TemplateCardActions(props: TemplateCardActionsProps) {
  const { item, model } = props;
  const shouldShowEditor = props.isEditing;
  return (
    <>
      {shouldShowEditor ? (
        <TemplateForm
          initialDescription={item.description}
          initialName={item.name}
          model={model}
          onCancel={props.onEdit}
          onSubmit={props.onSave}
          submitLabel={model.t("secondary:templates.save")}
        />
      ) : (
        <Button onClick={props.onEdit}>
          {model.t("secondary:templates.edit")}
        </Button>
      )}
      <TemplateLifecycleActions item={item} model={model} />
    </>
  );
}

/**
 * Displays one template with editing and lifecycle actions.
 *
 * @remarks
 * An unsuccessful save keeps the edit form available for correction.
 *
 * @param props - Template record and its page-level application actions.
 *
 * @returns A template card with the actions valid for its status.
 *
 */
function TemplateCard(props: TemplateCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const { item, model } = props;
  const hasDescription = item.description.length > 0;
  /**
   * Closes the editor only after the parent confirms persistence.
   *
   * @remarks
   * Failed updates retain the current form values for retry.
   *
   * @param name - Updated template name.
   *
   * @param description - Updated template description.
   *
   * @returns Whether the update was persisted.
   *
   */
  const save = async (name: string, description: string) => {
    const wasSaved = await model.updateTemplate(item.id, name, description);
    if (wasSaved) {
      setIsEditing(false);
    }
    return wasSaved;
  };
  return (
    <Card className="workspace-collection-card">
      <h3>{item.name}</h3>
      <p>
        {hasDescription ? item.description : model.statusLabels[item.status]}
      </p>
      <TemplateCardActions
        isEditing={isEditing}
        item={item}
        model={model}
        onEdit={() => {
          setIsEditing((editing) => !editing);
        }}
        onSave={save}
      />
    </Card>
  );
}

/**
 * Inputs for localized status filters.
 *
 * @remarks
 * Filter values update the query state owned by the page model.
 *
 */
interface TemplateStatusFiltersProps {
  /**
   * Current filter options and status selection.
   *
   * @remarks The selected value triggers a replacement collection query.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Renders localized template status filters.
 *
 * @remarks
 * Filter values are sent to the page model and then the API port.
 *
 * @param props - Current filter options and selection callback.
 *
 * @returns A row of status filter buttons.
 *
 */
function TemplateStatusFilters(props: TemplateStatusFiltersProps) {
  const { model } = props;
  return (
    <div className="workspace-collection-filters">
      {model.statusOptions.map((option) => {
        const isSelected = model.status === option.value;
        return (
          <Button
            key={option.value}
            variant={isSelected ? "primary" : "secondary"}
            onClick={() => {
              model.setStatus(option.value);
            }}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}

/**
 * Inputs for the template collection view.
 *
 * @remarks
 * The page-level model provides query state, labels, and mutations.
 *
 */
interface TemplateCollectionProps {
  /**
   * Current template query, translated labels, and mutation actions.
   *
   * @remarks These values are composed by the page-level model hook.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Renders query states, filters, and template cards.
 *
 * @remarks
 * Search and collection data are controlled by the parent page model.
 *
 * @param props - The current template collection model.
 *
 * @returns Search controls and the matching collection state.
 *
 */
export function TemplateCollection(props: TemplateCollectionProps) {
  const { model } = props;
  const searchLabel = model.t("secondary:templates.search");
  const shouldShowLoading =
    model.collection.isPending && !model.collection.hasData;
  const shouldShowEmptyState =
    !shouldShowLoading &&
    !model.collection.hasError &&
    model.collection.items.length === 0;
  const shouldShowError = model.collection.hasError;
  return (
    <>
      <div className="workspace-collection-toolbar">
        <TextInput
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={model.search}
          onChange={(event) => {
            model.onSearch(event.currentTarget.value);
          }}
        />
      </div>
      <TemplateStatusFilters model={model} />
      {shouldShowLoading ? (
        <WorkspaceCollectionSkeleton
          label={model.t("secondary:templates.loading")}
        />
      ) : null}
      {shouldShowError ? (
        <div role="alert">{model.t("secondary:templates.error")}</div>
      ) : null}
      {shouldShowEmptyState ? (
        <EmptyState
          title={model.t("secondary:templates.empty")}
          detail={model.t("secondary:templates.emptyDetail")}
        />
      ) : null}
      <div className="workspace-collection-grid">
        {model.collection.items.map((item) => (
          <TemplateCard item={item} key={item.id} model={model} />
        ))}
      </div>
    </>
  );
}

/**
 * Inputs for the template page heading and create form.
 *
 * @remarks
 * Creation state and translated strings come from the page model.
 *
 */
interface TemplatePageHeaderProps {
  /**
   * Current translated labels and creation state.
   *
   * @remarks Form visibility and request feedback are owned by the page model.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Renders the page heading and its optional template creation form.
 *
 * @remarks
 * Create visibility and mutation feedback remain owned by the page model.
 *
 * @param props - The current template collection model.
 *
 * @returns The localized heading and create form when requested.
 *
 */
export function TemplatePageHeader(props: TemplatePageHeaderProps) {
  const { model } = props;
  const shouldShowCreateForm = model.isCreating;
  return (
    <>
      <PageHeader
        eyebrow={model.t("secondary:templates.eyebrow")}
        title={model.t("secondary:templates.title")}
        description={model.t("secondary:templates.description")}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              model.setIsCreating((value) => !value);
            }}
          >
            {model.t("secondary:templates.primaryAction")}
          </Button>
        }
      />
      {shouldShowCreateForm ? (
        <Card className="workspace-collection-form">
          <TemplateForm
            initialDescription=""
            initialName=""
            model={model}
            onCancel={() => {
              model.setIsCreating(false);
            }}
            onSubmit={model.createTemplate}
            submitLabel={model.t("secondary:templates.create")}
          />
        </Card>
      ) : null}
    </>
  );
}
