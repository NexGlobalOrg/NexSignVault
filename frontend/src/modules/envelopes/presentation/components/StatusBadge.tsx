import { Badge, type BadgeVariant } from "@nex-ui/react";

import { useNexSignVaultTranslation } from "@/i18n/use-nexsignvault-translation.js";
import type { NexSignVaultTranslationKey } from "@/i18n/use-nexsignvault-translation.js";
import {
  EnvelopeDisplayStatuses,
  type EnvelopeDisplayStatus,
} from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Maps envelope display statuses to reusable semantic badge variants.
 *
 * @remarks
 * Every display status has a corresponding class.
 *
 */
const statusVariants: Record<EnvelopeDisplayStatus, BadgeVariant> = {
  [EnvelopeDisplayStatuses.AwaitingSignature]: "info",
  [EnvelopeDisplayStatuses.Cancelled]: "neutral",
  [EnvelopeDisplayStatuses.InReview]: "info",
  [EnvelopeDisplayStatuses.Completed]: "success",
  [EnvelopeDisplayStatuses.Draft]: "neutral",
  [EnvelopeDisplayStatuses.Expired]: "danger",
  [EnvelopeDisplayStatuses.ExpiringSoon]: "warning",
};

/**
 * Maps envelope display statuses to localized label keys.
 *
 * @remarks
 * Badge labels are resolved using the current application language.
 *
 */
export const statusTranslationKeys: Record<
  EnvelopeDisplayStatus,
  NexSignVaultTranslationKey
> = {
  [EnvelopeDisplayStatuses.AwaitingSignature]:
    "envelopes:envelope.status.awaiting_signature",
  [EnvelopeDisplayStatuses.Cancelled]: "envelopes:envelope.status.cancelled",
  [EnvelopeDisplayStatuses.InReview]: "envelopes:envelope.status.in_review",
  [EnvelopeDisplayStatuses.Completed]: "envelopes:envelope.status.completed",
  [EnvelopeDisplayStatuses.Draft]: "envelopes:envelope.status.draft",
  [EnvelopeDisplayStatuses.Expired]: "envelopes:envelope.status.expired",
  [EnvelopeDisplayStatuses.ExpiringSoon]:
    "envelopes:envelope.status.expiring_soon",
};

/**
 * Renders the localized badge for an envelope status.
 *
 * @remarks
 * The status also determines the badge's styling class.
 *
 * @param root0 - Badge properties.
 *
 * @param root0.status - Display status to present.
 *
 * @returns The status badge element.
 *
 */
export function StatusBadge({
  status,
}: {
  /**
   * Status represented by the badge.
   *
   * @remarks
   * It selects both the label and styling.
   *
   */
  readonly status: EnvelopeDisplayStatus;
}) {
  const { t } = useNexSignVaultTranslation();

  return (
    <Badge className="status-badge" variant={statusVariants[status]}>
      <span aria-hidden="true" />
      {t(statusTranslationKeys[status])}
    </Badge>
  );
}
