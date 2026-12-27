import { serializeUtcTimestamp } from "@nexsignvault/validation/time";

import type { LocalDateTimeParts } from "@/shared/timezone/local-date-time.js";
import { getTimeZoneOffsetMinutes } from "@/shared/timezone/time-zone.js";

/**
 * Milliseconds in one second used by calendar candidate calculations.
 *
 * @remarks Date stores epoch milliseconds while timezone helpers use minute offsets.
 *
 */
const MILLISECONDS_PER_SECOND = 1000;
/**
 * Seconds in one minute used to express wall-clock epochs.
 *
 * @remarks This is an absolute unit conversion, not a local timezone offset.
 *
 */
const SECONDS_PER_MINUTE = 60;
/**
 * Minutes in one hour used by timezone offset calculations.
 *
 * @remarks IANA offsets are normalized to signed whole minutes.
 *
 */
const MINUTES_PER_HOUR = 60;
/**
 * Hourly search radius used to discover surrounding timezone transitions.
 *
 * @remarks Sampling spans the maximum civil offset and adjacent transition.
 *
 */
const OFFSET_SCAN_HOURS = 36;
/**
 * Hours between sampled timezone offsets during wall-clock resolution.
 *
 * @remarks Candidate instants are subsequently verified through Intl parts.
 *
 */
const OFFSET_SAMPLE_HOURS = 3;
/**
 * Default seconds when a local wall-clock value omits seconds.
 *
 * @remarks Local datetime fields with no seconds represent the start of that minute.
 *
 */
const DEFAULT_SECOND = 0;
/**
 * Minimum year supported by the shared Date-based wall-clock conversion.
 *
 * @remarks Years before the Common Era are outside the product's scheduling range.
 *
 */
const MINIMUM_CALENDAR_YEAR = 1;
/**
 * Maximum month number in the Gregorian calendar.
 *
 * @remarks Calendar fields use one-based months rather than JavaScript indexes.
 *
 */
const MAXIMUM_CALENDAR_MONTH = 12;
/**
 * Maximum day field before validating the specific month.
 *
 * @remarks A month-specific round trip rejects dates such as February thirty.
 *
 */
const MAXIMUM_CALENDAR_DAY = 31;
/**
 * One-based month to zero-based Date month adjustment.
 *
 * @remarks JavaScript Date methods represent months from zero through eleven.
 *
 */
const MONTH_ADJUSTMENT = 1;
/**
 * Maximum hour in the twenty-four-hour local clock.
 *
 * @remarks Midnight is zero and the last hour begins at twenty-three.
 *
 */
const MAXIMUM_LOCAL_HOUR = 23;
/**
 * Maximum minute and second value on the local clock.
 *
 * @remarks The terminal value is fifty-nine.
 *
 */
const MAXIMUM_LOCAL_SUBHOUR = 59;

/**
 * Validates calendar and clock fields independently before conversion.
 *
 * @remarks This rejects normalized impossible dates before timezone logic runs.
 *
 * @param parts - Local wall-clock fields to inspect.
 *
 * @returns Whether fields are integral and form a real date and clock value.
 *
 */
export function isValidLocalDateTime(parts: LocalDateTimeParts): boolean {
  const isCalendarDateValid = isValidCalendarDate(parts);
  const isClockTimeValid = isValidClockTime(parts);
  return isCalendarDateValid && isClockTimeValid;
}

/**
 * Builds a UTC epoch for wall-clock fields without host-local interpretation.
 *
 * @remarks The result is a search origin, not a persisted timestamp.
 *
 * @param parts - Valid local wall-clock fields.
 *
 * @returns Epoch milliseconds treating the fields as if they were UTC.
 *
 */
export function createWallClockEpoch(parts: LocalDateTimeParts): number {
  const calendarDate = createUtcCalendarDate(
    parts.year,
    parts.month,
    parts.day,
  );
  calendarDate.setUTCHours(
    parts.hour,
    parts.minute,
    parts.second ?? DEFAULT_SECOND,
    0,
  );
  return calendarDate.getTime();
}

/**
 * Creates a UTC calendar date while avoiding Date.UTC's 0-99 year adjustment.
 *
 * @remarks It preserves supplied calendar fields before timezone resolution.
 *
 * @param year - Gregorian year.
 *
 * @param month - One-based month.
 *
 * @param day - Calendar day number encoded in the UTC calendar date.
 *
 * @returns Date object anchored at midnight UTC for those calendar fields.
 *
 */
export function createUtcCalendarDate(
  year: number,
  month: number,
  day: number,
): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - MONTH_ADJUSTMENT, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/**
 * Samples offsets around a naive UTC epoch to discover transition candidates.
 *
 * @remarks Sampling catches both sides of nearby daylight-saving transitions.
 *
 * @param wallClockEpoch - Local fields interpreted as a UTC epoch.
 *
 * @param timeZone - Timezone used to calculate offsets at sample instants.
 *
 * @returns Unique offsets observed across the transition sampling window.
 *
 */
export function sampleTimeZoneOffsets(
  wallClockEpoch: number,
  timeZone: string,
): ReadonlySet<number> {
  const scanMilliseconds = hoursToMilliseconds(OFFSET_SCAN_HOURS);
  const sampleMilliseconds = hoursToMilliseconds(OFFSET_SAMPLE_HOURS);
  const offsets = new Set<number>();
  for (
    let delta = -scanMilliseconds;
    delta <= scanMilliseconds;
    delta += sampleMilliseconds
  ) {
    const sampleInstant = new Date(wallClockEpoch + delta);
    offsets.add(getTimeZoneOffsetMinutes(sampleInstant, timeZone));
  }
  return offsets;
}

/**
 * Converts an hour duration to milliseconds for sampling absolute instants.
 *
 * @remarks The conversion uses fixed hour/minute/second units, not calendar days.
 *
 * @param hours - Nonnegative number of hours.
 *
 * @returns Equivalent duration in milliseconds.
 *
 */
function hoursToMilliseconds(hours: number): number {
  return (
    hours * MINUTES_PER_HOUR * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND
  );
}

/**
 * Inputs used to resolve UTC candidates from sampled timezone offsets.
 *
 * @remarks Each candidate is formatted back into the requested IANA zone.
 *
 */
interface CandidateResolutionInput {
  /**
   * Local fields represented as an epoch before timezone offsets are applied.
   *
   * @remarks This is not a UTC timestamp until a candidate offset is applied.
   *
   */
  readonly wallClockEpoch: number;
  /**
   * Requested local wall-clock fields.
   *
   * @remarks Candidate instants must format back to exactly these values.
   *
   */
  readonly parts: LocalDateTimeParts;
  /**
   * IANA timezone used to verify local candidate fields.
   *
   * @remarks It has already passed IANA validation.
   *
   */
  readonly timeZone: string;
  /**
   * Distinct offsets sampled around the naive epoch.
   *
   * @remarks Multiple offsets can yield repeated local times.
   *
   */
  readonly offsets: ReadonlySet<number>;
}

/**
 * Resolves candidate instants from sampled timezone offsets.
 *
 * @remarks Every result is serialized with the canonical UTC-Z helper.
 *
 * @param input - Wall-clock epoch, expected fields, timezone, and offsets.
 *
 * @param input.wallClockEpoch - Local fields represented on an epoch.
 *
 * @param input.parts - Requested local wall-clock fields.
 *
 * @param input.timeZone - Validated IANA timezone for reverse formatting.
 *
 * @param input.offsets - Candidate minute offsets observed around the epoch.
 *
 * @returns Matching UTC-Z timestamps sorted chronologically.
 *
 */
export function findMatchingUtcCandidates({
  wallClockEpoch,
  parts,
  timeZone,
  offsets,
}: CandidateResolutionInput): readonly string[] {
  const candidates: string[] = [];
  for (const offsetMinutes of offsets) {
    const candidate = new Date(
      wallClockEpoch -
        offsetMinutes * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND,
    );
    const matchesLocalParts = localPartsMatch(candidate, parts, timeZone);
    if (matchesLocalParts) candidates.push(serializeUtcTimestamp(candidate));
  }
  return [...new Set(candidates)].sort();
}

/**
 * Checks whether a Gregorian calendar date exists before conversion.
 *
 * @remarks A UTC calendar round trip rejects values automatically normalized by Date.
 *
 * @param parts - Local calendar fields to check.
 *
 * @returns Whether the year, month, and day form a real calendar date.
 *
 */
function isValidCalendarDate(parts: LocalDateTimeParts): boolean {
  const isYearValid = isIntegerInRange(
    parts.year,
    MINIMUM_CALENDAR_YEAR,
    Number.MAX_SAFE_INTEGER,
  );
  const isMonthValid = isIntegerInRange(
    parts.month,
    MONTH_ADJUSTMENT,
    MAXIMUM_CALENDAR_MONTH,
  );
  const isDayValid = isIntegerInRange(
    parts.day,
    MONTH_ADJUSTMENT,
    MAXIMUM_CALENDAR_DAY,
  );
  const hasValidCalendarRanges = isYearValid && isMonthValid && isDayValid;
  if (!hasValidCalendarRanges) return false;
  const calendarDate = createUtcCalendarDate(
    parts.year,
    parts.month,
    parts.day,
  );
  const matchesYear = calendarDate.getUTCFullYear() === parts.year;
  const matchesMonth =
    calendarDate.getUTCMonth() + MONTH_ADJUSTMENT === parts.month;
  const matchesDay = calendarDate.getUTCDate() === parts.day;
  return matchesYear && matchesMonth && matchesDay;
}

/**
 * Checks that each provided local clock component is an integer in range.
 *
 * @remarks Missing seconds represent the first instant of the selected minute.
 *
 * @param parts - Local clock fields to validate.
 *
 * @returns Whether the hour, minute, and second values are valid.
 *
 */
function isValidClockTime(parts: LocalDateTimeParts): boolean {
  const second = parts.second ?? DEFAULT_SECOND;
  const isHourValid = isIntegerInRange(parts.hour, 0, MAXIMUM_LOCAL_HOUR);
  const isMinuteValid = isIntegerInRange(
    parts.minute,
    0,
    MAXIMUM_LOCAL_SUBHOUR,
  );
  const isSecondValid = isIntegerInRange(second, 0, MAXIMUM_LOCAL_SUBHOUR);
  return isHourValid && isMinuteValid && isSecondValid;
}

/**
 * Checks whether one integer belongs to an inclusive range.
 *
 * @remarks Calendar fields and clock components share this invariant.
 *
 * @param value - Integer to validate.
 *
 * @param minimum - Inclusive minimum value.
 *
 * @param maximum - Inclusive maximum value.
 *
 * @returns Whether the value is integral and in range.
 *
 */
function isIntegerInRange(
  value: number,
  minimum: number,
  maximum: number,
): boolean {
  const isInteger = Number.isInteger(value);
  const isWithinBounds = value >= minimum && value <= maximum;
  return isInteger && isWithinBounds;
}

/**
 * Compares a candidate instant's local parts with requested wall-clock fields.
 *
 * @remarks Intl extracts each calendar part in the supplied IANA timezone.
 *
 * @param instant - Candidate absolute instant.
 *
 * @param expected - Requested local wall-clock fields.
 *
 * @param timeZone - Timezone used to extract the candidate's local parts.
 *
 * @returns Whether all represented calendar and time fields match.
 *
 */
function localPartsMatch(
  instant: Date,
  expected: LocalDateTimeParts,
  timeZone: string,
): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const values = new Map(parts.map((part) => [part.type, Number(part.value)]));
  const matchesYear = values.get("year") === expected.year;
  const matchesMonth = values.get("month") === expected.month;
  const matchesDay = values.get("day") === expected.day;
  const matchesHour = values.get("hour") === expected.hour;
  const matchesMinute = values.get("minute") === expected.minute;
  const matchesSecond =
    values.get("second") === (expected.second ?? DEFAULT_SECOND);
  return (
    matchesYear &&
    matchesMonth &&
    matchesDay &&
    matchesHour &&
    matchesMinute &&
    matchesSecond
  );
}
