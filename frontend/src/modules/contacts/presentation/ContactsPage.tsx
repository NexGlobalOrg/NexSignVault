import { SearchInput, Select } from "@nex-ui/react";

import type { Contact } from "@nexsignvault/validation/contacts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { ContactCreate } from "@/modules/contacts/presentation/ContactCreate.js";
import { ContactGrid } from "@/modules/contacts/presentation/ContactGrid.js";
import {
  useContactCollection,
  type ContactCollectionState,
} from "@/modules/contacts/presentation/use-contact-collection.js";
import { ListingToolbar } from "@/shared/components/ListingToolbar.js";
import { useLocationFilter } from "@/shared/hooks/use-location-filter.js";

/**
 * Workspace-scoped contact page inputs.
 *
 * @remarks
 * Data operations arrive through the application port and search is owned by
 * the application shell.
 *
 */
interface ContactsPageProps {
  /**
   * Contract-backed operations for this workspace's contacts.
   *
   * @remarks Presentation does not access HTTP or mock persistence directly.
   *
   */
  readonly contacts: ContactPort;
  /**
   * Current server-side search query.
   *
   * @remarks Search changes are delegated to the application shell.
   *
   */
  readonly search: string;
  /**
   * Callback updating the application-owned search query.
   *
   * @remarks The page does not own global search state.
   *
   */
  readonly onSearch: (value: string) => void;
  /**
   * Stable identifier of the currently selected workspace.
   *
   * @remarks Workspace changes cancel and reload the collection query.
   *
   */
  readonly workspaceId: string;
}

/**
 * Filter value that requests all contact statuses.
 *
 * @remarks
 * The port translates this sentinel to an omitted status constraint.
 *
 */
const allStatusFilter = "all";
/**
 * Supported contact status filter values with the all sentinel first.
 *
 * @remarks
 * The tuple order defines the fallback used for missing or invalid URL values.
 *
 */
const contactStatusValues = [allStatusFilter, "active", "archived"] as const;
/**
 * Contact status filter value accepted by the page controls.
 *
 * @remarks
 * The union includes the all sentinel and both lifecycle statuses.
 *
 */
type ContactStatusFilter = (typeof contactStatusValues)[number];

/**
 * Presents workspace contacts through the application-owned port.
 *
 * @remarks
 * Search and status changes reload the collection; mutations use the port.
 *
 * @param props - Workspace-scoped contact operations and search state.
 *
 * @param props.contacts - Workspace contact operations.
 *
 * @param props.search - Current server-side search query.
 *
 * @param props.onSearch - Callback updating search state.
 *
 * @param props.workspaceId - Current workspace identifier.
 *
 * @returns The contact collection and its available actions.
 *
 */
export function ContactsPage({
  contacts,
  search,
  onSearch,
  workspaceId,
}: ContactsPageProps) {
  const [status, setStatus] = useLocationFilter<ContactStatusFilter>(
    "/contacts",
    contactStatusValues,
  );
  const collection = useContactCollection(contacts, {
    search,
    status,
    workspaceId,
  });
  const isCountPending = collection.isPending && !collection.hasData;
  const isSearchPending =
    collection.hasData && collection.isFetching && search.trim().length > 0;
  return (
    <div className="page-content workspace-collection-page">
      <ContactCreate contacts={contacts} act={collection.act} />
      <ContactFilters
        count={collection.items.length}
        hasData={collection.hasData}
        isCountPending={isCountPending}
        isSearchPending={isSearchPending}
        search={search}
        onSearch={onSearch}
        status={status}
        setStatus={setStatus}
      />
      <ContactFeedback collection={collection} />
      <ContactGrid collection={collection} contacts={contacts} />
    </div>
  );
}

/**
 * Search and status controls for the collection.
 *
 * @remarks
 * Search is owned by the shell and status by the contacts page.
 *
 */
interface ContactFiltersProps extends Pick<
  ContactsPageProps,
  "search" | "onSearch"
> {
  /**
   * Number of contacts in the loaded collection.
   *
   * @remarks
   * The count is reported only after the collection request succeeds.
   *
   */
  readonly count: number;
  /**
   * Whether the current collection response has loaded.
   *
   * @remarks
   * Loading and failed requests do not expose a result count.
   *
   */
  readonly hasData: boolean;
  /**
   * Whether the initial collection count is still waiting for a response.
   *
   * @remarks
   * A decorative placeholder reserves count geometry during the request.
   *
   */
  readonly isCountPending: boolean;
  /**
   * Whether search results are waiting on the active collection request.
   *
   * @remarks
   * Pending feedback appears only while cached results revalidate a search.
   *
   */
  readonly isSearchPending: boolean;
  /**
   * Selected server status filter.
   *
   * @remarks The all sentinel requests all contact statuses.
   *
   */
  readonly status: ContactStatusFilter;
  /**
   * Updates the selected status filter.
   *
   * @remarks A change triggers a new collection request.
   *
   */
  readonly setStatus: (value: ContactStatusFilter) => void;
}

/**
 * Builds localized options for the contact status filter.
 *
 * @remarks
 * The all sentinel precedes the lifecycle statuses in display order.
 *
 * @param t - Translator for status filter labels.
 *
 * @returns Filter options accepted by the shared select control.
 *
 */
function createContactStatusOptions(
  t: ReturnType<typeof useNexSignVaultTranslation>["t"],
) {
  const statusLabels: Record<Contact["status"], string> = {
    active: t("secondary:contacts.statusActive"),
    archived: t("secondary:contacts.statusArchived"),
  };
  return [
    { label: t("secondary:contacts.statusAll"), value: allStatusFilter },
    ...Object.entries(statusLabels).map(([value, label]) => ({
      label,
      value,
    })),
  ];
}

/**
 * Renders the localized search, status filter, and result count controls.
 *
 * @remarks
 * Status choices use the existing contact lifecycle values through the shared
 * listing toolbar composition.
 *
 * @param props - Controlled search, status, and count values.
 *
 * @param props.count - Number of contacts in the loaded collection.
 *
 * @param props.hasData - Whether the collection response has loaded.
 *
 * @param props.isCountPending - Whether the initial count is still loading.
 *
 * @param props.isSearchPending - Whether search waits on the active query.
 *
 * @param props.onSearch - Updates caller-owned search text.
 *
 * @param props.search - Current caller-owned search text.
 *
 * @param props.setStatus - Updates the selected status filter.
 *
 * @param props.status - Current status filter value.
 *
 * @returns The contact collection toolbar.
 *
 */
function ContactFilters(props: ContactFiltersProps) {
  const {
    count,
    hasData,
    isCountPending,
    isSearchPending,
    search,
    onSearch,
    status,
    setStatus,
  } = props;
  const { t } = useNexSignVaultTranslation();
  const searchLabel = t("secondary:contacts.search");
  const statusOptions = createContactStatusOptions(t);
  const countText = hasData
    ? t("secondary:contacts.resultCount", { count })
    : undefined;
  return (
    <ListingToolbar
      controls={
        <Select
          className="listing-toolbar-control"
          label={t("secondary:contacts.statusFilter")}
          onValueChange={(nextValue) => {
            const hasSelectedStatus = nextValue !== "";
            if (hasSelectedStatus) {
              setStatus(nextValue as ContactStatusFilter);
            }
          }}
          options={statusOptions}
          value={status}
        />
      }
      count={countText}
      isCountPending={isCountPending}
      search={
        <SearchInput
          clearLabel={t("common:app.clearSearch")}
          isPending={isSearchPending}
          label={searchLabel}
          onValueChange={onSearch}
          pendingLabel={t("common:app.searching")}
          placeholder={searchLabel}
          value={search}
        />
      }
    />
  );
}

/**
 * Inputs for localized collection feedback.
 *
 * @remarks
 * Existing items stay visible independently of this feedback.
 *
 */
interface ContactFeedbackProps {
  /**
   * Request state and current collection.
   *
   * @remarks Empty feedback is shown only when neither pending nor failed.
   *
   */
  readonly collection: ContactCollectionState;
}

/**
 * Renders loading, failure, and empty collection feedback.
 *
 * @remarks
 * Pending or failed requests never display the empty state.
 *
 * @param props - Current collection request state.
 *
 * @returns Localized feedback for the collection.
 *
 */
function ContactFeedback(props: ContactFeedbackProps) {
  const { collection } = props;
  const { t } = useNexSignVaultTranslation();
  const shouldShowError = collection.hasError;
  return shouldShowError ? (
    <div role="alert">{t("secondary:contacts.error")}</div>
  ) : null;
}
