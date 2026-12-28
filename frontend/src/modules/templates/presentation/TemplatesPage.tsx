import { useState } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { TemplatePort } from "@/modules/templates/application/template-port.js";
import {
  TemplateCollection,
  TemplatePageHeader,
} from "@/modules/templates/presentation/template-page-parts.js";
import { useTemplateCollection } from "@/modules/templates/presentation/use-template-collection.js";
import { useLocationFilter } from "@/shared/hooks/use-location-filter.js";

/**
 * Workspace-scoped template page inputs.
 *
 * @remarks
 * Data operations arrive through the application port and search is owned by
 * the application shell.
 *
 */
interface TemplatesPageProps {
  /**
   * Contract-backed operations for the selected workspace.
   *
   * @remarks
   * The presentation receives capabilities without knowing the HTTP adapter.
   *
   */
  readonly templates: TemplatePort;
  /**
   * Current server-side search query.
   *
   * @remarks
   * The application shell owns this search state.
   *
   */
  readonly search: string;
  /**
   * Callback updating application-owned search state.
   *
   * @remarks
   * Search is shared with the workspace collection navigation.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Stable identifier of the currently selected workspace.
   *
   * @remarks
   * It invalidates stale collection requests when workspace context changes.
   *
   */
  readonly workspaceId: string;
  /**
   * Opens the envelope creation workflow for a selected published template.
   *
   * @remarks
   * The template feature owns selection; the application owns navigation.
   *
   */
  readonly onUseTemplate: (templateId: string) => void;
}

/**
 * Translation function used to prepare template presentation labels.
 *
 * @remarks
 * Keeping label construction outside the page hook limits its responsibilities.
 *
 */
type TemplateTranslator = ReturnType<typeof useNexSignVaultTranslation>["t"];

/**
 * Builds the translated labels and filter options for template collections.
 *
 * @remarks
 * Status values are mapped to localized copy before reaching visible controls.
 *
 * @param t - Translation function from the application locale.
 *
 * @returns The labels and status options shared by template page parts.
 *
 */
function getTemplatePageLabels(t: TemplateTranslator) {
  const labels = {
    nameLabel: t("secondary:templates.name"),
    descriptionLabel: t("secondary:templates.descriptionLabel"),
    editLabel: t("secondary:templates.edit"),
    saveLabel: t("secondary:templates.save"),
    cancelLabel: t("secondary:templates.cancel"),
    duplicateLabel: t("secondary:templates.duplicate"),
    archiveLabel: t("secondary:templates.archive"),
  };
  const statusLabels: Record<Template["status"], string> = {
    [draftStatus]: t("secondary:templates.statusDraft"),
    [publishedStatus]: t("secondary:templates.statusPublished"),
    [archivedStatus]: t("secondary:templates.statusArchived"),
  };
  const statusOptions = [
    { value: allStatusFilter, label: t("secondary:templates.statusAll") },
    ...Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
  ];
  return { labels, statusLabels, statusOptions };
}

/**
 * Status used for newly created and duplicated templates.
 *
 * @remarks
 * New records remain drafts until a separate publish operation is requested.
 *
 */
const draftStatus = "draft";
/**
 * Status identifying published templates.
 *
 * @remarks
 * The server-owned lifecycle value is mapped to a localized label.
 *
 */
const publishedStatus = "published";
/**
 * Status identifying archived templates.
 *
 * @remarks
 * Archived templates remain visible when the corresponding filter is selected.
 *
 */
const archivedStatus = "archived";
/**
 * Filter value that requests all template statuses.
 *
 * @remarks
 * This sentinel is translated to an omitted status constraint by the API port.
 *
 */
const allStatusFilter = "all";
/**
 * Supported status filter values in template toolbar order.
 *
 * @remarks
 * The location filter accepts only these values and treats the first as the default.
 *
 */
const templateStatusFilters = [
  allStatusFilter,
  draftStatus,
  publishedStatus,
  archivedStatus,
] as const;
/**
 * Filter value accepted by the template status location state.
 *
 * @remarks
 * The union matches the supported toolbar status filters.
 *
 */
type TemplateStatusFilter = (typeof templateStatusFilters)[number];
/**
 * Supported template status filter values as strings for membership checks.
 *
 * @remarks
 * The widened view lets raw toolbar values be checked without narrowing casts.
 *
 */
const templateStatusFilterValues: readonly string[] = templateStatusFilters;

/**
 * Checks whether a raw value names a supported template status filter.
 *
 * @remarks
 * Unsupported values leave the active filter untouched.
 *
 * @param value - Raw value selected by the toolbar control.
 *
 * @returns Whether the value is a supported template status filter.
 *
 */
function isTemplateStatusFilter(value: string): value is TemplateStatusFilter {
  return templateStatusFilterValues.includes(value);
}

/**
 * Creates template lifecycle callbacks over collection mutations.
 *
 * @remarks
 * It centralizes create, update, duplicate, publish, archive and reuse actions
 * while keeping the page hook responsible for composition state.
 *
 * @param input - Template port and collection mutation state.
 *
 * @param input.templates - Workspace template operations.
 *
 * @param input.collection - Collection query and mutation state.
 *
 * @param input.setIsCreating - Controls create-form visibility.
 *
 * @param input.onUseTemplate - Opens the envelope workflow for a template.
 *
 * @returns Lifecycle callbacks for template cards and the create form.
 *
 */
interface TemplateLifecycleActionsInput {
  /**
   * Workspace template operations.
   *
   * @remarks
   * Every callback reaches the template HTTP port.
   *
   */
  readonly templates: TemplatePort;
  /**
   * Collection query and mutation state.
   *
   * @remarks
   * Mutations refresh the active workspace collection.
   *
   */
  readonly collection: ReturnType<typeof useTemplateCollection>;
  /**
   * Controls create-form visibility.
   *
   * @remarks
   * It closes the form after successful creation.
   *
   */
  readonly setIsCreating: (value: boolean) => void;
  /**
   * Opens the envelope workflow for a selected template.
   *
   * @remarks
   * The application callback owns navigation and overlay state.
   *
   */
  readonly onUseTemplate: (templateId: string) => void;
}

/**
 * Creates template lifecycle callbacks over the collection mutation state.
 *
 * @remarks
 * It keeps create, edit, duplicate, publish, archive and reuse behavior
 * separate from page composition.
 *
 * @param input - Template port and collection callbacks.
 *
 * @returns Lifecycle callbacks for template cards and forms.
 *
 */
function createTemplateLifecycleActions(input: TemplateLifecycleActionsInput) {
  /**
   * Creates a draft template and closes the form after persistence succeeds.
   *
   * @remarks
   * Request failures retain the form through collection mutation state.
   *
   * @param name - Validated template name.
   *
   * @param description - Optional template description.
   *
   * @returns Whether the create mutation committed successfully.
   *
   */
  const createTemplate = async (name: string, description: string) => {
    const wasCreated = await input.collection.mutate((signal) =>
      input.templates.create({ name, description }, signal),
    );
    if (wasCreated) input.setIsCreating(false);
    return wasCreated;
  };
  /**
   * Archives one template through the workspace mutation port.
   *
   * @remarks
   * The collection refresh is owned by the shared mutation state.
   *
   * @param id - Template identifier selected by the card.
   *
   * @returns Whether the mutation succeeded.
   *
   */
  const archiveTemplate = (id: string) =>
    input.collection.mutate((signal) =>
      input.templates.update(id, { status: archivedStatus }, signal),
    );
  /**
   * Creates a separate draft copy of one template.
   *
   * @remarks
   * The port assigns the copy identity and timestamps.
   *
   * @param id - Source template identifier.
   *
   * @returns Whether the mutation succeeded.
   *
   */
  const duplicateTemplate = (id: string) =>
    input.collection.mutate((signal) => input.templates.duplicate(id, signal));
  /**
   * Publishes one draft template.
   *
   * @remarks
   * Lifecycle status is validated and persisted by the HTTP port.
   *
   * @param id - Draft template identifier.
   *
   * @returns Whether the mutation succeeded.
   *
   */
  const publishTemplate = (id: string) =>
    input.collection.mutate((signal) =>
      input.templates.update(id, { status: publishedStatus }, signal),
    );
  /**
   * Starts envelope creation using a selected published template.
   *
   * @remarks
   * The application callback owns navigation and modal state.
   *
   * @param id - Selected published template identifier.
   *
   * @returns Nothing; the application opens the envelope workflow.
   *
   */
  const useTemplate = (id: string) => {
    input.onUseTemplate(id);
  };
  /**
   * Updates template metadata through the workspace mutation port.
   *
   * @remarks
   * Failed updates leave the card editor mounted for retry.
   *
   * @param id - Template identifier selected for editing.
   *
   * @param name - Replacement template name.
   *
   * @param description - Replacement template description.
   *
   * @returns Whether the update mutation committed successfully.
   *
   */
  const updateTemplate = (id: string, name: string, description: string) =>
    input.collection.mutate((signal) =>
      input.templates.update(id, { name, description }, signal),
    );
  return {
    archiveTemplate,
    createTemplate,
    duplicateTemplate,
    publishTemplate,
    updateTemplate,
    useTemplate,
  };
}

/**
 * Builds the translated data and callbacks used by the templates page.
 *
 * @remarks
 * Collection requests and mutations remain behind the application port.
 *
 * @param props - Workspace-scoped data and search inputs.
 *
 * @returns The translated page model and its current collection state.
 *
 */
function useTemplatePageModel(props: TemplatesPageProps) {
  const { templates, search, onSearch, workspaceId } = props;
  const { t } = useNexSignVaultTranslation();
  const [isCreating, setIsCreating] = useState(false);
  const [status, setLocationStatus] = useLocationFilter(
    "/templates",
    templateStatusFilters,
  );

  /**
   * Applies a supported toolbar status selection to the collection filter.
   *
   * @remarks
   * Unsupported values are ignored, matching the location filter guard.
   *
   * @param nextValue - Raw status value selected by the toolbar control.
   *
   * @returns Nothing; supported values update the active filter.
   *
   */
  function setStatus(nextValue: string): void {
    const isSupportedStatus = isTemplateStatusFilter(nextValue);
    if (isSupportedStatus) {
      setLocationStatus(nextValue);
    }
  }
  const collection = useTemplateCollection({
    templates,
    search,
    status,
    workspaceId,
  });
  const pageLabels = getTemplatePageLabels(t);
  const lifecycle = createTemplateLifecycleActions({
    collection,
    onUseTemplate: props.onUseTemplate,
    setIsCreating,
    templates,
  });
  return {
    ...lifecycle,
    collection,
    isCreating,
    labels: pageLabels.labels,
    onSearch,
    search,
    setIsCreating,
    setStatus,
    status,
    statusLabels: pageLabels.statusLabels,
    statusOptions: pageLabels.statusOptions,
    templates,
    t,
  };
}

/**
 * Translated template collection state and its application-port callbacks.
 *
 * @remarks
 * Presentation parts receive the model rather than separate duplicate props.
 *
 */
export type TemplatePageModel = ReturnType<typeof useTemplatePageModel>;

/**
 * Inputs for the lightweight template page composition.
 *
 * @remarks
 * The view consumes a single model so collection state stays consistent.
 *
 */
interface TemplatePageViewProps {
  /**
   * Current translated page state and application actions.
   *
   * @remarks The model is produced by `useTemplatePageModel`.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Composes the localized template heading and collection components.
 *
 * @remarks
 * The page model owns all data and mutations.
 *
 * @param props - The current template page model and composition inputs.
 *
 * @returns A complete workspace template collection page.
 *
 */
function TemplatePageView(props: TemplatePageViewProps) {
  const { model } = props;
  return (
    <div className="page-content workspace-collection-page">
      <TemplatePageHeader model={model} />
      <TemplateCollection model={model} />
    </div>
  );
}

/**
 * Presents workspace templates through the application-owned HTTP port.
 *
 * @remarks
 * Search and status changes reload the collection while mutations persist
 * through the supplied application port.
 *
 * @param props - Workspace-scoped template operations and search state.
 *
 * @returns The template collection and its available actions.
 *
 */
export function TemplatesPage(props: TemplatesPageProps) {
  return <TemplatePageView model={useTemplatePageModel(props)} />;
}
