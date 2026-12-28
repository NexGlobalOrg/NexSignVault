import { z } from "zod";

/**
 * Validates a canonical ISO 8601/RFC 3339 absolute timestamp in UTC.
 *
 * @remarks
 * Offset timestamps and timezone-less local values are deliberately rejected;
 * the wire representation uses a literal `Z` designator.
 *
 */
export const utcTimestampSchema = z.iso
  .datetime({ offset: false })
  .describe(
    "Canonical RFC 3339 absolute UTC timestamp with a literal Z designator.",
  );

/**
 * Serializes a valid instant as the canonical UTC ISO representation.
 *
 * @remarks
 * `Date.prototype.toISOString` always emits UTC with `Z`; this wrapper rejects
 * invalid Date values before they can cross an API boundary.
 *
 * @param instant - Absolute instant to serialize.
 *
 * @returns Canonical RFC 3339 UTC timestamp.
 *
 * @throws {RangeError} When the supplied Date does not represent a valid instant.
 *
 */
export function serializeUtcTimestamp(instant: Date): string {
  const isValidInstant = Number.isFinite(instant.getTime());
  if (!isValidInstant) {
    throw new RangeError("Cannot serialize an invalid instant as UTC.");
  }
  return utcTimestampSchema.parse(instant.toISOString());
}

/**
 * Validates a calendar date without assigning it a timezone or instant.
 *
 * @remarks
 * Date-only values use the ISO `YYYY-MM-DD` form and must be real Gregorian
 * calendar dates.
 *
 */
export const dateOnlySchema = z.iso
  .date()
  .describe("ISO 8601 calendar date without timezone or time-of-day.");

/**
 * Canonical UTC instant validated at API and persistence boundaries.
 *
 * @remarks The type is a compile-time alias for the Z-only wire representation.
 *
 */
export type UtcTimestamp = z.infer<typeof utcTimestampSchema>;
/**
 * Calendar date validated without timezone conversion.
 *
 * @remarks Date-only values stay as YYYY-MM-DD and are never shifted as instants.
 *
 */
export type DateOnly = z.infer<typeof dateOnlySchema>;
