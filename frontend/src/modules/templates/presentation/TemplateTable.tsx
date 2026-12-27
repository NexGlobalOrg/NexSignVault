import {
  Badge,
  DataTable,
  dataTableColumnAlignments,
  EmptyState,
  type BadgeVariant,
  type DataTableColumn,
} from "@nex-ui/react";
import { useRef, useState } from "react";

import type { Template } from "@nexsignvault/validation/templates";

import { TemplateEditDialog } from "@/modules/templates/presentation/TemplateEditDialog.js";
import { TemplateLifecycleActions } from "@/modules/templates/presentation/TemplateLifecycleActions.js";
import type { TemplatePageModel } from "@/modules/templates/presentation/TemplatesPage.js";
import { usePendingAction } from "@/shared/hooks/use-pending-action.js";

/**
 * Localized column heading keys shared by loaded and loading template columns.
 *
 * @remarks
 * Sharing the keys keeps each skeleton heading aligned with its data column.
 *
 */
const TEMPLATE_COLUMN_KEYS = {
  actions: "secondary:templates.columnActions",
  description: "secondary:templates.descriptionLabel",
  name: "secondary:templates.name",
  status: "secondary:templates.columnStatus",
} as const;

/**
 * Number of skeleton rows shown while templates load for the first time.
 *
 * @remarks
 * The placeholder count reserves stable table geometry before data arrives.
 *
 */
const TEMPLATE_LOADING_ROW_COUNT = 4;

/**
 * Inputs for one template row's lifecycle action cell.
 *
 * @remarks
 * Each row owns its edit dialog state and pending guard.
 *
 */
interface TemplateRowActionsProps {
  /**
   * Template record represented by the row.
   *
   * @remarks
   * Lifecycle actions use its current status and identifier.
   *
   */
  readonly item: Template;
  /**
   * Current page model and localized labels.
   *
   * @remarks
   * Mutations remain behind the page model callbacks.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Renders lifecycle actions and the edit dialog for one template row.
 *
 * @remarks
 * Publish/use remains directly visible; edit, duplicate and archive live in
 * the contextual menu. Editing opens a dedicated dialog.
 *
 * @param props - Template record and page model.
 *
 * @param props.item - Template record represented by the row.
 *
 * @param props.model - Current page model and localized labels.
 *
 * @returns The row action controls and its dedicated edit dialog.
 *
 */
function TemplateRowActions({ item, model }: TemplateRowActionsProps) {
  const action = usePendingAction();
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<Template | null>(null);
  const [editSession, setEditSession] = useState(0);
  const isEditingRef = useRef(false);
  isEditingRef.current = isEditing;
  const hasEditingItem = editingItem !== null;
  /**
   * Persists edited template metadata and closes the dialog on success.
   *
   * @remarks
   * Failed saves keep the dialog open with the entered values intact.
   *
   * @param name - Replacement template name.
   *
   * @param description - Replacement template description.
   *
   * @returns Whether the update mutation committed successfully.
   *
   */
  const save = async (name: string, description: string) => {
    const wasSaved = await model.updateTemplate(item.id, name, description);
    if (wasSaved) {
      setIsEditing(false);
    }
    return wasSaved;
  };
  /**
   * Opens the edit dialog with a fresh session for the row template.
   *
   * @remarks
   * The session key remounts the dialog so form state starts from the item.
   *
   * @returns Nothing; dialog visibility and editing item are updated.
   *
   */
  const openEdit = () => {
    setEditingItem(item);
    setEditSession((session) => session + 1);
    setIsEditing(true);
  };
  return (
    <div className="workspace-collection-actions entity-row-actions">
      <TemplateLifecycleActions
        action={action}
        item={item}
        model={model}
        onEdit={openEdit}
      />
      {hasEditingItem ? (
        <TemplateEditDialog
          action={action}
          item={editingItem}
          key={editSession}
          model={model}
          onClose={() => {
            setIsEditing(false);
          }}
          onExitComplete={() => {
            const hasEditingClosed = !isEditingRef.current;
            if (hasEditingClosed) {
              setEditingItem(null);
            }
          }}
          onSubmit={save}
          open={isEditing}
        />
      ) : null}
    </div>
  );
}

/**
 * Renders the localized template status badge.
 *
 * @remarks
 * Published templates use the success variant; draft and archived templates use
 * the neutral variant while their text label carries the status.
 *
 * @param props - Template status and localized label.
 *
 * @param props.status - Template lifecycle status.
 *
 * @param props.label - Localized status label.
 *
 * @returns The status badge element.
 *
 */
function TemplateStatusBadge({
  status,
  label,
}: {
  /**
   * Template lifecycle status.
   *
   * @remarks
   * The value selects the semantic badge variant.
   *
   */
  readonly status: Template["status"];
  /**
   * Localized status label.
   *
   * @remarks
   * Text remains the primary status indicator.
   *
   */
  readonly label: string;
}) {
  const isPublished = status === "published";
  const variant: BadgeVariant = isPublished ? "success" : "neutral";
  return <Badge variant={variant}>{label}</Badge>;
}

/**
 * Creates the template name column for the listing table.
 *
 * @remarks
 * Cells truncate long names while preserving the full accessible text.
 *
 * @param model - Current template page model and translator.
 *
 * @returns The name column definition.
 *
 */
function createTemplateNameColumn(
  model: TemplatePageModel,
): DataTableColumn<Template> {
  return {
    alignment: dataTableColumnAlignments.default,
    header: model.t(TEMPLATE_COLUMN_KEYS.name),
    id: "name",
    maxWidth: "18rem",
    minWidth: "10rem",
    renderCell: (item) => (
      <span className="entity-cell-truncate entity-name-cell">{item.name}</span>
    ),
  };
}

/**
 * Creates the template description column for the listing table.
 *
 * @remarks
 * Templates without a description display a localized placeholder label.
 *
 * @param model - Current template page model and translator.
 *
 * @returns The description column definition.
 *
 */
function createTemplateDescriptionColumn(
  model: TemplatePageModel,
): DataTableColumn<Template> {
  const { t } = model;
  return {
    alignment: dataTableColumnAlignments.description,
    header: t(TEMPLATE_COLUMN_KEYS.description),
    id: "description",
    maxWidth: "28rem",
    minWidth: "14rem",
    renderCell: (item) => {
      const hasDescription = item.description.length > 0;
      const description = hasDescription
        ? item.description
        : t("secondary:templates.noDescription");
      return (
        <span className="entity-cell-truncate entity-description-cell">
          {description}
        </span>
      );
    },
  };
}

/**
 * Creates the template status column for the listing table.
 *
 * @remarks
 * The cell reuses the localized status badge presentation.
 *
 * @param model - Current template page model and localized status labels.
 *
 * @returns The status column definition.
 *
 */
function createTemplateStatusColumn(
  model: TemplatePageModel,
): DataTableColumn<Template> {
  return {
    alignment: dataTableColumnAlignments.status,
    header: model.t(TEMPLATE_COLUMN_KEYS.status),
    id: "status",
    minWidth: "7rem",
    renderCell: (item) => (
      <TemplateStatusBadge
        label={model.statusLabels[item.status]}
        status={item.status}
      />
    ),
  };
}

/**
 * Creates the template lifecycle action column for the listing table.
 *
 * @remarks
 * The visually hidden heading labels the row action controls for assistive
 * technology without adding visible metadata.
 *
 * @param model - Current template page model and mutation callbacks.
 *
 * @returns The actions column definition.
 *
 */
function createTemplateActionsColumn(
  model: TemplatePageModel,
): DataTableColumn<Template> {
  return {
    alignment: dataTableColumnAlignments.action,
    header: (
      <span className="sr-only">{model.t(TEMPLATE_COLUMN_KEYS.actions)}</span>
    ),
    id: "actions",
    minWidth: "11rem",
    renderCell: (item) => <TemplateRowActions item={item} model={model} />,
  };
}

/**
 * Builds the columns for the template listing table.
 *
 * @remarks
 * Column headers carry labels once; cells use truncation and localized status
 * presentation without repeated metadata labels.
 *
 * @param model - Current template page model and translator.
 *
 * @returns Typed columns for the template table.
 *
 */
function createTemplateColumns(
  model: TemplatePageModel,
): readonly DataTableColumn<Template>[] {
  return [
    createTemplateNameColumn(model),
    createTemplateDescriptionColumn(model),
    createTemplateStatusColumn(model),
    createTemplateActionsColumn(model),
  ];
}

/**
 * Builds the localized skeleton columns shown during initial loading.
 *
 * @remarks
 * Each placeholder mirrors the geometry and heading of its data column.
 *
 * @param model - Current template page model and translator.
 *
 * @returns Loading configuration matching the loaded table columns.
 *
 */
function createTemplateLoadingState(model: TemplatePageModel) {
  const { t } = model;
  return {
    columns: [
      {
        alignment: dataTableColumnAlignments.default,
        id: "name",
        label: t(TEMPLATE_COLUMN_KEYS.name),
        placeholderWidth: "8rem",
        shape: "text" as const,
      },
      {
        alignment: dataTableColumnAlignments.description,
        id: "description",
        label: t(TEMPLATE_COLUMN_KEYS.description),
        placeholderWidth: "14rem",
        shape: "text" as const,
      },
      {
        alignment: dataTableColumnAlignments.status,
        id: "status",
        label: t(TEMPLATE_COLUMN_KEYS.status),
        shape: "badge" as const,
      },
      {
        alignment: dataTableColumnAlignments.action,
        headerVisuallyHidden: true,
        id: "actions",
        label: t(TEMPLATE_COLUMN_KEYS.actions),
        shape: "action" as const,
      },
    ],
    label: t("secondary:templates.loading"),
    rows: TEMPLATE_LOADING_ROW_COUNT,
  };
}

/**
 * Inputs for the template listing table.
 *
 * @remarks
 * The page model supplies collection state, labels and lifecycles.
 *
 */
interface TemplateTableProps {
  /**
   * Current template page model.
   *
   * @remarks
   * Collection rows and mutation callbacks come from this model.
   *
   */
  readonly model: TemplatePageModel;
}

/**
 * Renders templates as a scan-friendly table with contextual actions.
 *
 * @remarks
 * Loading and empty states remain inside the table region; template previews
 * are unavailable, so rows use aligned columns instead of cards.
 *
 * @param props - Current template page model.
 *
 * @param props.model - Current template page model.
 *
 * @returns The template table, loading skeleton or localized empty state.
 *
 */
export function TemplateTable({ model }: TemplateTableProps) {
  const { t } = model;
  const columns = createTemplateColumns(model);
  const isInitialLoading =
    model.collection.isPending && !model.collection.hasData;
  const hasError = model.collection.hasError;
  const hasItems = model.collection.items.length > 0;
  const shouldShowEmpty = !isInitialLoading && !hasError && !hasItems;
  const loading = isInitialLoading
    ? createTemplateLoadingState(model)
    : undefined;
  const hasLoadingState = loading !== undefined;
  return (
    <DataTable
      animateBodyOnMount
      columns={columns}
      isFetching={model.collection.isFetching}
      {...(shouldShowEmpty
        ? {
            emptyState: (
              <EmptyState
                title={t("secondary:templates.empty")}
                detail={t("secondary:templates.emptyDetail")}
              />
            ),
          }
        : {})}
      getRowId={(item) => item.id}
      label={t("secondary:templates.title")}
      {...(hasLoadingState ? { loading } : {})}
      rows={model.collection.items}
      tableClassName="entity-listing-table"
    />
  );
}
