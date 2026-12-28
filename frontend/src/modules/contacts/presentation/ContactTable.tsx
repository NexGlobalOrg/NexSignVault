import {
  Badge,
  DataTable,
  dataTableColumnAlignments,
  EmptyState,
  type BadgeVariant,
  type DataTableColumn,
  type DataTableLoading,
} from "@nex-ui/react";

import type { Contact } from "@nexsignvault/validation/contacts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { ContactRowActions } from "@/modules/contacts/presentation/ContactRowActions.js";
import type { ContactCollectionState } from "@/modules/contacts/presentation/use-contact-collection.js";
import type { ContactEditState } from "@/modules/contacts/presentation/use-contact-edit.js";

/**
 * Localized column heading keys shared by loaded and loading contact columns.
 *
 * @remarks
 * Sharing the keys keeps each skeleton heading aligned with its data column.
 *
 */
const CONTACT_COLUMN_KEYS = {
  actions: "secondary:contacts.columnActions",
  company: "secondary:contacts.company",
  email: "secondary:contacts.email",
  name: "secondary:contacts.name",
  status: "secondary:contacts.columnStatus",
} as const;

/**
 * Options used to build the contact table columns.
 *
 * @remarks
 * Actor callbacks and editor state are shared by all rows.
 *
 */
interface ContactColumnOptions {
  /**
   * Workspace contact operations.
   *
   * @remarks
   * Row actions call this application port.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Collection mutation runner.
   *
   * @remarks
   * Row actions report failures and refresh through this runner.
   *
   */
  readonly act: ContactCollectionState["act"];
  /**
   * Shared contact editor state.
   *
   * @remarks
   * The edit action selects the row's contact for editing.
   *
   */
  readonly edit: ContactEditState;
  /**
   * Translator for localized column headings and status labels.
   *
   * @remarks
   * Headers carry the labels once for every row.
   *
   */
  readonly t: ReturnType<typeof useNexSignVaultTranslation>["t"];
}

/**
 * Renders the localized contact status badge.
 *
 * @remarks
 * Active and archived contacts use semantic badge variants and text labels.
 *
 * @param props - Contact status and localized label.
 *
 * @param props.status - Contact lifecycle status selecting the badge variant.
 *
 * @param props.label - Localized status text shown inside the badge.
 *
 * @returns The status badge element.
 *
 */
function ContactStatusBadge({
  status,
  label,
}: {
  /**
   * Contact lifecycle status.
   *
   * @remarks
   * The value selects the semantic badge variant.
   *
   */
  readonly status: Contact["status"];
  /**
   * Localized status label.
   *
   * @remarks
   * Text remains the primary status indicator.
   *
   */
  readonly label: string;
}) {
  const isActive = status === "active";
  const variant: BadgeVariant = isActive ? "success" : "neutral";
  return <Badge variant={variant}>{label}</Badge>;
}

/**
 * Builds the comparable text columns for the contact table.
 *
 * @remarks
 * Each cell truncates visually while keeping the complete value in the DOM.
 *
 * @param t - Translator for localized column headings.
 *
 * @returns Name, email, and organization columns.
 *
 */
function createContactTextColumns(
  t: ContactColumnOptions["t"],
): readonly DataTableColumn<Contact>[] {
  return [
    {
      alignment: dataTableColumnAlignments.default,
      header: t(CONTACT_COLUMN_KEYS.name),
      id: "name",
      maxWidth: "18rem",
      minWidth: "10rem",
      renderCell: (item) => (
        <span className="entity-cell-truncate entity-name-cell">
          {item.name}
        </span>
      ),
    },
    {
      alignment: dataTableColumnAlignments.email,
      header: t(CONTACT_COLUMN_KEYS.email),
      id: "email",
      maxWidth: "20rem",
      minWidth: "14rem",
      renderCell: (item) => (
        <span className="entity-cell-truncate entity-email-cell">
          {item.email}
        </span>
      ),
    },
    {
      alignment: dataTableColumnAlignments.default,
      header: t(CONTACT_COLUMN_KEYS.company),
      id: "company",
      maxWidth: "16rem",
      minWidth: "10rem",
      renderCell: (item) => (
        <span className="entity-cell-truncate entity-company-cell">
          {item.company}
        </span>
      ),
    },
  ];
}

/**
 * Builds the columns for the compact contact table.
 *
 * @remarks
 * Name, email, organization and status are comparable columns; the contextual
 * action cell uses the shared row actions.
 *
 * @param options - Operations, editor state and localized labels.
 *
 * @returns Typed columns for the contact table.
 *
 */
function createContactColumns(
  options: ContactColumnOptions,
): readonly DataTableColumn<Contact>[] {
  const { act, contacts, edit, t } = options;
  const statusLabels: Record<Contact["status"], string> = {
    active: t("secondary:contacts.statusActive"),
    archived: t("secondary:contacts.statusArchived"),
  };
  return [
    ...createContactTextColumns(t),
    {
      alignment: dataTableColumnAlignments.status,
      header: t(CONTACT_COLUMN_KEYS.status),
      id: "status",
      minWidth: "7rem",
      renderCell: (item) => (
        <ContactStatusBadge
          label={statusLabels[item.status]}
          status={item.status}
        />
      ),
    },
    {
      alignment: dataTableColumnAlignments.action,
      header: <span className="sr-only">{t(CONTACT_COLUMN_KEYS.actions)}</span>,
      id: "actions",
      minWidth: "9rem",
      renderCell: (item) => (
        <ContactRowActions
          act={act}
          contacts={contacts}
          edit={edit}
          item={item}
        />
      ),
    },
  ];
}

/**
 * Builds the decorative loading columns for the contact table.
 *
 * @remarks
 * Column identifiers, labels, and alignments mirror the loaded columns.
 *
 * @param t - Translator for localized column headings.
 *
 * @returns Loading column descriptors aligned with the contact columns.
 *
 */
function createContactLoadingColumns(
  t: ContactColumnOptions["t"],
): DataTableLoading["columns"] {
  return [
    {
      alignment: dataTableColumnAlignments.default,
      id: "name",
      label: t(CONTACT_COLUMN_KEYS.name),
      placeholderWidth: "8rem",
      shape: "text",
    },
    {
      alignment: dataTableColumnAlignments.email,
      id: "email",
      label: t(CONTACT_COLUMN_KEYS.email),
      placeholderWidth: "12rem",
      shape: "text",
    },
    {
      alignment: dataTableColumnAlignments.default,
      id: "company",
      label: t(CONTACT_COLUMN_KEYS.company),
      placeholderWidth: "7rem",
      shape: "text",
    },
    {
      alignment: dataTableColumnAlignments.status,
      id: "status",
      label: t(CONTACT_COLUMN_KEYS.status),
      shape: "badge",
    },
    {
      alignment: dataTableColumnAlignments.action,
      id: "actions",
      label: t(CONTACT_COLUMN_KEYS.actions),
      headerVisuallyHidden: true,
      shape: "action",
    },
  ];
}

/**
 * Builds the loading state for the contact table body.
 *
 * @remarks
 * A decorative table skeleton reserves loaded row geometry during the request.
 *
 * @param t - Translator for localized loading copy and headings.
 *
 * @returns Loading descriptors for the contact table.
 *
 */
function createContactLoadingState(
  t: ContactColumnOptions["t"],
): DataTableLoading {
  return {
    columns: createContactLoadingColumns(t),
    label: t("secondary:contacts.loading"),
    rows: 4,
  };
}

/**
 * Inputs for the compact contact listing table.
 *
 * @remarks
 * Loading and empty states stay inside the table region.
 *
 */
interface ContactTableProps {
  /**
   * Current contact collection state and mutation runner.
   *
   * @remarks
   * The table derives loading, rows and empty state from it.
   *
   */
  readonly collection: ContactCollectionState;
  /**
   * Workspace contact operations.
   *
   * @remarks
   * Row actions call this port.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Shared contact editor state.
   *
   * @remarks
   * Edit actions select the row contact for the dialog.
   *
   */
  readonly edit: ContactEditState;
}

/**
 * Renders contacts as a compact table with comparable fields and actions.
 *
 * @remarks
 * Long text truncates inside bounded columns while its full value remains in
 * the DOM; empty and loading states preserve localized feedback.
 *
 * @param props - Collection state, contact operations and editor state.
 *
 * @param props.collection - Contact collection query and mutation state.
 *
 * @param props.contacts - Workspace contact operations for row actions.
 *
 * @param props.edit - Shared contact editor state for row actions.
 *
 * @returns The contact table or its localized empty/loading state.
 *
 */
export function ContactTable({
  collection,
  contacts,
  edit,
}: ContactTableProps) {
  const { t } = useNexSignVaultTranslation();
  const columns = createContactColumns({
    act: collection.act,
    contacts,
    edit,
    t,
  });
  const isInitialLoading = collection.isPending && !collection.hasData;
  const hasError = collection.hasError;
  const hasItems = collection.items.length > 0;
  const shouldShowEmpty = !isInitialLoading && !hasError && !hasItems;
  const loadingProps = isInitialLoading
    ? { loading: createContactLoadingState(t) }
    : {};
  const emptyProps = shouldShowEmpty
    ? {
        emptyState: (
          <EmptyState
            title={t("secondary:contacts.empty")}
            detail={t("secondary:contacts.emptyDetail")}
          />
        ),
      }
    : {};
  return (
    <DataTable
      animateBodyOnMount
      columns={columns}
      isFetching={collection.isFetching}
      {...emptyProps}
      getRowId={(item) => item.id}
      label={t("secondary:contacts.title")}
      {...loadingProps}
      rows={collection.items}
      tableClassName="entity-listing-table"
    />
  );
}
