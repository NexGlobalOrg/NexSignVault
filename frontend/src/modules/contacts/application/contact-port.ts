import type {
  Contact,
  ContactCollection,
  ListContactsQuery,
} from "@nexsignvault/validation/contacts";

import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Normalized contact operation failure.
 *
 * @remarks
 * The UI can inspect the stable API failure without depending on transport
 * implementations.
 *
 */
export class ContactRequestError extends Error {
  /**
   * Retains the normalized API failure for localized presentation.
   *
   * @remarks
   * The failure does not expose a backend implementation to the UI.
   *
   * @param failure - Stable error code and optional field failures.
   *
   */
  constructor(readonly failure: ApiFailure) {
    super("The contact request failed.");
    this.name = "ContactRequestError";
  }
}

/**
 * Workspace contact operations supplied by application composition.
 *
 * @remarks
 * HTTP adapters implement this boundary so presentation code remains
 * independent of the selected backend.
 *
 */
export interface ContactPort {
  /**
   * Lists contacts matching the standardized paginated workspace query.
   *
   * @remarks
   * The adapter enforces workspace scope and returns validated paginated API
   * records; search, status filtering, sorting and pagination are server-owned.
   *
   * @param query - Normalized search, filter, sort and pagination parameters.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The validated paginated contact collection.
   *
   */
  readonly list: (
    query: ListContactsQuery,
    signal: AbortSignal,
  ) => Promise<ContactCollection>;
  /**
   * Creates a workspace contact.
   *
   * @remarks
   * Contact identity fields are validated by the HTTP contract.
   *
   * @param input - Name, email, and optional company.
   *
   * @param input.name - Contact display name.
   *
   * @param input.email - Address used for envelope recipients.
   *
   * @param input.company - Optional associated company name.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The created contact.
   *
   */
  readonly create: (
    input: {
      /**
       * Contact's display name.
       *
       * @remarks
       * The API requires a non-whitespace name within its configured limit.
       *
       */
      readonly name: string;
      /**
       * Contact's address used for envelope recipients.
       *
       * @remarks
       * The API validates the address before storing it.
       *
       */
      readonly email: string;
      /**
       * Optional company associated with the contact.
       *
       * @remarks
       * An empty company value is valid.
       *
       */
      readonly company: string;
    },
    signal: AbortSignal,
  ) => Promise<Contact>;
  /**
   * Updates contact metadata or status.
   *
   * @remarks
   * The server validates allowed fields and workspace ownership.
   *
   * @param id - Stable contact identifier.
   *
   * @param changes - Fields to update.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The updated contact.
   *
   */
  readonly update: (
    id: string,
    changes: Partial<{
      /**
       * Replacement contact name.
       *
       * @remarks
       * The API validates the updated value against contact constraints.
       *
       */
      name: string;
      /**
       * Replacement contact address.
       *
       * @remarks
       * The updated address is validated before persistence.
       *
       */
      email: string;
      /**
       * Replacement company name.
       *
       * @remarks
       * An empty replacement clears the company association.
       *
       */
      company: string;
      /**
       * Contract lifecycle status requested for the contact.
       *
       * @remarks
       * Only contract-supported statuses are accepted.
       *
       */
      status: string;
    }>,
    signal: AbortSignal,
  ) => Promise<Contact>;
  /**
   * Creates a separate active copy of a contact.
   *
   * @remarks
   * The server assigns the new identifier and timestamps.
   *
   * @param id - Stable contact identifier to copy.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The created copy.
   *
   */
  readonly duplicate: (id: string, signal: AbortSignal) => Promise<Contact>;
}
