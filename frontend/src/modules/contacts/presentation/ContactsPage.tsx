import { Button, EmptyState, TextInput } from "@nex-ui/react";
import { useState } from "react";

import type { Contact } from "@nexsignvault/validation/contacts";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { ContactPort } from "@/modules/contacts/application/contact-port.js";
import { ContactCreate } from "@/modules/contacts/presentation/ContactCreate.js";
import { ContactGrid } from "@/modules/contacts/presentation/ContactGrid.js";
import {
  useContactCollection,
  type ContactCollectionState,
} from "@/modules/contacts/presentation/use-contact-collection.js";
import { WorkspaceCollectionSkeleton } from "@/shared/components/WorkspaceCollectionSkeleton.js";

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
  const [status, setStatus] = useState(allStatusFilter);
  const collection = useContactCollection(contacts, {
    search,
    status,
    workspaceId,
  });
  return (
    <div className="page-content workspace-collection-page">
      <ContactCreate contacts={contacts} act={collection.act} />
      <ContactFilters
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
   * Selected server status filter.
   *
   * @remarks The all sentinel requests all contact statuses.
   *
   */
  readonly status: string;
  /**
   * Updates the selected status filter.
   *
   * @remarks A change triggers a new collection request.
   *
   */
  readonly setStatus: (value: string) => void;
}

/**
 * Renders the localized search and status controls.
 *
 * @remarks
 * Status choices use the existing contact lifecycle values.
 *
 * @param props - Controlled search and status values.
 *
 * @returns The contact collection controls.
 *
 */
function ContactFilters(props: ContactFiltersProps) {
  const { search, onSearch, status, setStatus } = props;
  const { t } = useNexSignVaultTranslation();
  const searchLabel = t("secondary:contacts.search");
  const statusLabels: Record<Contact["status"], string> = {
    active: t("secondary:contacts.statusActive"),
    archived: t("secondary:contacts.statusArchived"),
  };
  return (
    <>
      <div className="workspace-collection-toolbar">
        <TextInput
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={search}
          onChange={(event) => {
            onSearch(event.currentTarget.value);
          }}
        />
      </div>
      <div className="workspace-collection-filters">
        {(
          [
            [allStatusFilter, t("secondary:contacts.statusAll")],
            ...Object.entries(statusLabels),
          ] as const
        ).map(([value, label]) => {
          const isSelected = status === value;
          return (
            <Button
              key={value}
              variant={isSelected ? "primary" : "secondary"}
              onClick={() => {
                setStatus(value);
              }}
            >
              {label}
            </Button>
          );
        })}
      </div>
    </>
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
  const shouldShowLoading = collection.isPending && !collection.hasData;
  const shouldShowError = collection.hasError;
  const shouldShowEmptyState =
    !shouldShowLoading && !shouldShowError && collection.items.length === 0;
  return (
    <>
      {shouldShowLoading ? (
        <WorkspaceCollectionSkeleton label={t("secondary:contacts.loading")} />
      ) : null}
      {shouldShowError ? (
        <div role="alert">{t("secondary:contacts.error")}</div>
      ) : null}
      {shouldShowEmptyState ? (
        <EmptyState
          title={t("secondary:contacts.empty")}
          detail={t("secondary:contacts.emptyDetail")}
        />
      ) : null}
    </>
  );
}
