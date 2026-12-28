/**
 * Identifies statuses displayed for envelopes.
 *
 * @remarks
 * These values describe presentation states rather than the create-response contract.
 *
 */
export enum EnvelopeDisplayStatuses {
  /**
   * Marks an envelope awaiting a signature.
   *
   * @remarks
   * The dashboard treats this status as active.
   *
   */
  AwaitingSignature = "awaiting_signature",
  /** Marks an envelope cancelled before completion. */
  Cancelled = "cancelled",
  /**
   * Marks a completed envelope.
   *
   * @remarks
   * This status can be selected as a list filter.
   *
   */
  Completed = "completed",
  /**
   * Marks an envelope as a draft.
   *
   * @remarks
   * Drafts can be selected as a list filter.
   *
   */
  Draft = "draft",
  /** Marks an envelope that exceeded its signing deadline. */
  Expired = "expired",
  /**
   * Marks an envelope as expiring soon.
   *
   * @remarks
   * The dashboard treats this status as active.
   *
   */
  ExpiringSoon = "expiring_soon",
  /**
   * Marks an envelope as being reviewed.
   *
   * @remarks
   * The dashboard treats this status as active.
   *
   */
  InReview = "in_review",
}

/**
 * Represents an envelope presentation status.
 *
 * @remarks
 * The allowed values come from the display-status enum.
 *
 */
export type EnvelopeDisplayStatus = EnvelopeDisplayStatuses;

/**
 * Defines aggregate filters for the envelope list.
 *
 * @remarks
 * Individual completed and draft statuses are also supported as filters.
 *
 */
export enum EnvelopeFilters {
  /**
   * Selects all envelopes.
   *
   * @remarks
   * This aggregate filter does not restrict the display status.
   *
   */
  All = "all",
  /**
   * Selects envelopes in progress.
   *
   * @remarks
   * The list uses the active-status classification for this filter.
   *
   */
  InProgress = "in_progress",
}

/**
 * Represents a selectable envelope list filter.
 *
 * @remarks
 * The union combines aggregate filters with completed and draft statuses.
 *
 */
export type EnvelopeFilter =
  | EnvelopeFilters
  | EnvelopeDisplayStatuses.Completed
  | EnvelopeDisplayStatuses.Draft;

/**
 * Lists the available envelope filter choices.
 *
 * @remarks
 * The order determines the order of the supplied filter options.
 *
 */
export const envelopeFilterOptions: readonly EnvelopeFilter[] = [
  EnvelopeFilters.All,
  EnvelopeFilters.InProgress,
  EnvelopeDisplayStatuses.Completed,
  EnvelopeDisplayStatuses.Draft,
];

/**
 * Describes an envelope shown in the application.
 *
 * @remarks
 * Display-ready recipient and update labels accompany its status.
 *
 */
export interface Envelope {
  /**
   * Identifies the envelope.
   *
   * @remarks
   * Used to distinguish envelope entries.
   *
   */
  readonly id: string;
  /**
   * Provides the envelope title.
   *
   * @remarks
   * Displayed in the envelope list and details.
   *
   */
  readonly title: string;
  /**
   * Provides the recipient display name.
   *
   * @remarks
   * Shown alongside the envelope.
   *
   */
  readonly recipient: string;
  /**
   * Provides recipient initials.
   *
   * @remarks
   * Used in the recipient presentation.
   *
   */
  readonly initials: string;
  /**
   * Provides the envelope display status.
   *
   * @remarks
   * Used for status display and filtering.
   *
   */
  readonly status: EnvelopeDisplayStatus;
  /**
   * Provides the last-update display label.
   *
   * @remarks
   * This field is presentation text rather than a parsed date.
   *
   */
  readonly updatedAt: string;
}
