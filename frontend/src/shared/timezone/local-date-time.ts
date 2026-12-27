import {
  dateOnlySchema,
  isValidIanaTimeZone,
} from "@nexsignvault/validation/time";

import {
  createUtcCalendarDate,
  createWallClockEpoch,
  findMatchingUtcCandidates,
  isValidLocalDateTime,
  sampleTimeZoneOffsets,
} from "@/shared/timezone/local-date-time-internals.js";

/**
 * Local calendar and clock fields supplied before resolving an absolute instant.
 *
 * @remarks These fields have no timezone until resolved with an IANA identifier.
 *
 */
export interface LocalDateTimeParts {
  /**
   * Gregorian calendar year.
   *
   * @remarks The supported range follows the JavaScript Date UTC range.
   *
   */
  readonly year: number;
  /**
   * One-based calendar month.
   *
   * @remarks Values are from one through twelve.
   *
   */
  readonly month: number;
  /**
   * Calendar day within the selected month.
   *
   * @remarks Impossible dates such as February 30 are rejected.
   *
   */
  readonly day: number;
  /**
   * Local hour in 24-hour form.
   *
   * @remarks Values are from zero through twenty-three.
   *
   */
  readonly hour: number;
  /**
   * Local minute.
   *
   * @remarks Values are from zero through fifty-nine.
   *
   */
  readonly minute: number;
  /**
   * Optional local second.
   *
   * @remarks Missing seconds are treated as zero.
   *
   */
  readonly second?: number;
}

/**
 * Successful, unambiguous resolution result.
 *
 * @remarks The canonical UTC value can be submitted to an API.
 *
 */
interface UniqueLocalDateTimeResolution {
  /**
   * Identifies an unambiguous local wall-clock conversion.
   *
   * @remarks Exactly one UTC instant maps back to the requested fields.
   *
   */
  readonly kind: "unique";
  /**
   * Canonical UTC instant for the local calendar and clock fields.
   *
   * @remarks This is safe to send to an API that requires UTC-Z timestamps.
   *
   */
  readonly utc: string;
}

/**
 * Resolution result requiring the caller to choose an occurrence.
 *
 * @remarks Fall-back transitions may repeat the same local wall-clock value.
 *
 */
interface AmbiguousLocalDateTimeResolution {
  /**
   * Identifies a repeated wall-clock value during a timezone transition.
   *
   * @remarks The local time occurs more than once in this IANA timezone.
   *
   */
  readonly kind: "ambiguous";
  /**
   * All matching UTC instants in chronological order.
   *
   * @remarks No candidate is chosen on the user's behalf.
   *
   */
  readonly candidates: readonly string[];
}

/**
 * Discriminated outcomes of converting a local date-time.
 *
 * @remarks Gap, overlap and invalid inputs require explicit caller behavior.
 *
 */
/**
 * Result for a local wall-clock value in a forward-transition gap.
 *
 * @remarks No absolute instant has the requested local fields.
 *
 */
interface NonexistentLocalDateTimeResolution {
  /**
   * Identifies a local value that did not occur.
   *
   * @remarks The caller must ask for a different wall-clock value.
   *
   */
  readonly kind: "nonexistent";
}

/**
 * Result for invalid local calendar or clock fields.
 *
 * @remarks The input must be corrected before conversion can be attempted.
 *
 */
interface InvalidLocalDateTimeResolution {
  /**
   * Identifies malformed local input.
   *
   * @remarks It is distinct from a DST gap or an unsupported timezone.
   *
   */
  readonly kind: "invalidDateTime";
}

/**
 * Result for an unsupported IANA timezone identifier.
 *
 * @remarks Offset strings are not accepted as timezone identities.
 *
 */
interface InvalidLocalTimeZoneResolution {
  /**
   * Identifies a timezone that Intl does not support.
   *
   * @remarks The preference validator normally rejects this before conversion.
   *
   */
  readonly kind: "invalidTimeZone";
}

/**
 * Discriminated outcomes of converting a local date-time.
 *
 * @remarks Gap, overlap and invalid inputs require explicit caller behavior.
 *
 */
export type LocalDateTimeResolution =
  | UniqueLocalDateTimeResolution
  | AmbiguousLocalDateTimeResolution
  | NonexistentLocalDateTimeResolution
  | InvalidLocalDateTimeResolution
  | InvalidLocalTimeZoneResolution;

/**
 * UTC bounds for one selected user's local calendar date.
 *
 * @remarks The start is inclusive and the following midnight is exclusive.
 *
 */
export interface UtcDateRange {
  /**
   * UTC instant corresponding to the selected local midnight.
   *
   * @remarks It is an RFC 3339 timestamp ending in Z.
   *
   */
  readonly start: string;
  /**
   * UTC instant corresponding to the next local midnight.
   *
   * @remarks The value may be 23 or 25 hours after start across DST changes.
   *
   */
  readonly end: string;
}

/**
 * Converts a local date-time to UTC without silently resolving DST anomalies.
 *
 * @remarks Gaps return `nonexistent`; repeated fall-back values return every UTC
 * candidate so a future scheduling UI can request explicit disambiguation.
 *
 * @param parts - Local wall-clock calendar fields.
 *
 * @param timeZone - Valid IANA timezone identifier.
 *
 * @returns Unique UTC value, ambiguous candidates, or a validation outcome.
 *
 */
export function resolveLocalDateTime(
  parts: LocalDateTimeParts,
  timeZone: string,
): LocalDateTimeResolution {
  const isLocalValueValid = isValidLocalDateTime(parts);
  if (!isLocalValueValid) return { kind: "invalidDateTime" };
  const isZoneValid = isValidIanaTimeZone(timeZone);
  if (!isZoneValid) return { kind: "invalidTimeZone" };
  const wallClockEpoch = createWallClockEpoch(parts);
  const offsets = sampleTimeZoneOffsets(wallClockEpoch, timeZone);
  const candidates = findMatchingUtcCandidates({
    wallClockEpoch,
    parts,
    timeZone,
    offsets,
  });
  const hasNoCandidate = candidates.length === 0;
  if (hasNoCandidate) return { kind: "nonexistent" };
  const hasOneCandidate = candidates.length === 1;
  const uniqueCandidate = candidates[0];
  const hasUniqueCandidate = hasOneCandidate && uniqueCandidate !== undefined;
  if (hasUniqueCandidate) {
    return { kind: "unique", utc: uniqueCandidate };
  }
  return { kind: "ambiguous", candidates };
}

/**
 * Calculates inclusive start and exclusive next-day UTC boundaries.
 *
 * @remarks Local days can be twenty-three or twenty-five hours. Midnight gaps
 * and overlaps return null rather than a silently shifted filter boundary.
 *
 * @param dateOnly - Local calendar date in ISO `YYYY-MM-DD` form.
 *
 * @param timeZone - IANA timezone whose calendar day is requested.
 *
 * @returns UTC boundary pair, or null when the date or zone is invalid/ambiguous.
 *
 */
export function getUtcRangeForLocalDate(
  dateOnly: string,
  timeZone: string,
): UtcDateRange | null {
  const parsedDate = dateOnlySchema.safeParse(dateOnly);
  const isCalendarDateValid = parsedDate.success;
  if (!isCalendarDateValid) return null;
  const [yearText, monthText, dayText] = parsedDate.data.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const start = resolveLocalDateTime(
    { year, month, day, hour: 0, minute: 0 },
    timeZone,
  );
  const nextDate = createUtcCalendarDate(year, month, day + 1);
  const end = resolveLocalDateTime(
    {
      year: nextDate.getUTCFullYear(),
      month: nextDate.getUTCMonth() + 1,
      day: nextDate.getUTCDate(),
      hour: 0,
      minute: 0,
    },
    timeZone,
  );
  const hasUniqueStart = start.kind === "unique";
  const hasUniqueEnd = end.kind === "unique";
  const hasUniqueBoundaries = hasUniqueStart && hasUniqueEnd;
  if (!hasUniqueBoundaries) return null;
  return { start: start.utc, end: end.utc };
}
