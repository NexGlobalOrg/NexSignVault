import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import type { NexSignVaultLanguage } from "@/i18n/resources.js";
import {
  EnvelopeDisplayStatuses,
  type Envelope,
} from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Sets the maximum number of recipient initials shown in the avatar.
 *
 * @remarks
 * The display model uses no more than two characters.
 *
 */
const MAX_RECIPIENT_INITIALS = 2;

/**
 * Maps API statuses into the presentation-owned status vocabulary.
 *
 * @remarks
 * The switch is exhaustive over the validated API status union.
 *
 * @param status - Stable status returned by the envelope API.
 *
 * @returns The matching display status.
 *
 * @throws {Error} When a value outside the validated API status union is received.
 *
 */
function mapEnvelopeStatus(
  status: EnvelopeListItem["status"],
): Envelope["status"] {
  switch (status) {
    case "awaiting_signature":
      return EnvelopeDisplayStatuses.AwaitingSignature;
    case "cancelled":
      return EnvelopeDisplayStatuses.Cancelled;
    case "completed":
      return EnvelopeDisplayStatuses.Completed;
    case "draft":
      return EnvelopeDisplayStatuses.Draft;
    case "expired":
      return EnvelopeDisplayStatuses.Expired;
    case "expiring_soon":
      return EnvelopeDisplayStatuses.ExpiringSoon;
    case "in_review":
      return EnvelopeDisplayStatuses.InReview;
    default:
      throw new Error("The envelope API returned an unsupported status.");
  }
}

/**
 * Produces a display name from the recipient address without changing its data.
 *
 * @remarks
 * The address local part is formatted for readability but is not translated.
 *
 * @param email - Recipient address returned by the API.
 *
 * @returns The address local part formatted as a readable name.
 *
 */
function getRecipientDisplayName(email: string): string {
  const localPart = email.split("@")[0] ?? email;
  const displayName = localPart
    .replaceAll(/[._-]+/g, " ")
    .trim()
    .replaceAll(/\s+/g, " ");
  const hasDisplayName = displayName.length > 0;

  return hasDisplayName ? displayName : email;
}

/**
 * Derives initials from a recipient display name.
 *
 * @remarks
 * Initials use locale-aware casing and are limited to the first two words.
 *
 * @param recipient - Recipient display name.
 *
 * @param language - Active NexSignVault locale.
 *
 * @returns Up to two initials for the recipient avatar.
 *
 */
function getRecipientInitials(
  recipient: string,
  language: NexSignVaultLanguage,
): string {
  const words = recipient.split(" ").filter(Boolean);
  const initials = words
    .slice(0, MAX_RECIPIENT_INITIALS)
    .map((word) => word[0])
    .join("");
  const hasInitials = initials.length > 0;

  return hasInitials
    ? initials.toLocaleUpperCase(language)
    : recipient.slice(0, MAX_RECIPIENT_INITIALS).toLocaleUpperCase(language);
}

/**
 * Formats an API timestamp according to the active interface locale.
 *
 * @remarks
 * Timestamp formatting follows the selected locale without changing the value.
 *
 * @param timestamp - ISO timestamp returned by the API.
 *
 * @param language - Active NexSignVault locale.
 *
 * @returns A locale-formatted date and time.
 *
 */
function formatUpdatedAt(
  timestamp: string,
  language: NexSignVaultLanguage,
): string {
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

/**
 * Maps a validated API list item into the envelope presentation model.
 *
 * @remarks
 * User-authored business content remains unchanged; only recipient display
 * formatting, status, and timestamp are adapted.
 *
 * @param item - Validated envelope list item returned by the API.
 *
 * @param language - Active locale used only for date and initials formatting.
 *
 * @returns A display-ready envelope view model.
 *
 */
export function mapEnvelopeListItem(
  item: EnvelopeListItem,
  language: NexSignVaultLanguage,
): Envelope {
  const recipient = getRecipientDisplayName(item.recipientEmail);

  return {
    id: item.id,
    title: item.title,
    recipient,
    initials: getRecipientInitials(recipient, language),
    status: mapEnvelopeStatus(item.status),
    updatedAt: formatUpdatedAt(item.updatedAt, language),
  };
}
