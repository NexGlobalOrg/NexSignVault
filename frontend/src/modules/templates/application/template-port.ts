import type {
  Template,
  TemplateCollection,
} from "@nexsignvault/validation/templates";

import type { ApiFailure } from "@/shared/errors/api-failure.js";

/**
 * Normalized template operation failure.
 *
 * @remarks
 * The UI can inspect the stable API failure without depending on transport
 * implementations.
 *
 */
export class TemplateRequestError extends Error {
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
    super("The template request failed.");
    this.name = "TemplateRequestError";
  }
}

/**
 * Workspace template operations supplied by application composition.
 *
 * @remarks
 * HTTP adapters implement this boundary so presentation code remains
 * independent of the selected backend.
 *
 */
export interface TemplatePort {
  /**
   * Lists templates matching the workspace query.
   *
   * @remarks
   * The adapter enforces workspace scope and returns validated API records.
   *
   * @param search - Text query applied by the server.
   *
   * @param status - Contract status filter or `all`.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The matching template collection.
   *
   */
  readonly list: (
    search: string,
    status: string,
    signal: AbortSignal,
  ) => Promise<TemplateCollection>;
  /**
   * Creates a draft template.
   *
   * @remarks
   * Creation is performed through the canonical workspace HTTP contract.
   *
   * @param input - Template name and description.
   *
   * @param input.name - User-visible name validated by the HTTP contract.
   *
   * @param input.description - Optional explanatory text stored with the template.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The created template.
   *
   */
  readonly create: (
    input: {
      /**
       * User-visible template name validated by the HTTP contract.
       *
       * @remarks
       * The API rejects whitespace-only or oversized names.
       *
       */
      readonly name: string;
      /**
       * Optional explanatory text stored with the template.
       *
       * @remarks
       * An empty description is valid for a new template.
       *
       */
      readonly description: string;
    },
    signal: AbortSignal,
  ) => Promise<Template>;
  /**
   * Updates template metadata or its lifecycle status.
   *
   * @remarks
   * The server validates allowed status transitions and fields.
   *
   * @param id - Stable template identifier.
   *
   * @param changes - Fields to update.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The updated template.
   *
   */
  readonly update: (
    id: string,
    changes: Partial<{
      /**
       * Replacement template name.
       *
       * @remarks
       * The API validates the updated value against template constraints.
       *
       */
      name: string;
      /**
       * Replacement explanatory text.
       *
       * @remarks
       * The change does not replace the template's other metadata.
       *
       */
      description: string;
      /**
       * Contract lifecycle status requested for the template.
       *
       * @remarks
       * Only statuses allowed by the contract may be persisted.
       *
       */
      status: string;
    }>,
    signal: AbortSignal,
  ) => Promise<Template>;
  /**
   * Creates a separate draft copy of a template.
   *
   * @remarks
   * The server assigns the new identifier and timestamps.
   *
   * @param id - Stable template identifier to copy.
   *
   * @param signal - Request cancellation signal.
   *
   * @returns The created copy.
   *
   */
  readonly duplicate: (id: string, signal: AbortSignal) => Promise<Template>;
}
