import type { TimeZonePreference } from "@nexsignvault/validation/session";
import {
  getSupportedIanaTimeZones,
  isValidIanaTimeZone,
} from "@nexsignvault/validation/time";

/**
 * Browser timezone used when detection fails or yields an invalid identifier.
 *
 * @remarks UTC is a named IANA zone with no daylight-saving transitions.
 *
 */
export const UTC_TIME_ZONE = "UTC";
/**
 * Minutes in one hour, used to convert Intl offsets to signed minutes.
 *
 * @remarks Timezone offsets are represented as minutes east of UTC.
 *
 */
const MINUTES_PER_HOUR = 60;
/**
 * Number of digits in an offset hour or minute field.
 *
 * @remarks Offset labels always use zero-padded two-digit components.
 *
 */
const OFFSET_COMPONENT_WIDTH = 2;
/**
 * Prefix emitted by Intl before a timezone offset.
 *
 * @remarks Intl appends a signed hour/minute value for nonzero offsets.
 *
 */
const GMT_OFFSET_PREFIX = "GMT";
/**
 * Character count for a leading sign.
 *
 * @remarks Offset parsers remove one sign character before reading digits.
 *
 */
const OFFSET_SIGN_LENGTH = 1;
/**
 * Number of valid UTC offset fields, excluding the sign.
 *
 * @remarks Long offsets contain one hour field and one minute field.
 *
 */
const OFFSET_COMPONENT_COUNT = 2;
/**
 * First ASCII decimal digit code point used by Intl offset validation.
 *
 * @remarks Intl timezone offsets use ASCII digits.
 *
 */
const ASCII_ZERO = 48;
/**
 * Last ASCII decimal digit code point used by Intl offset validation.
 *
 * @remarks Together with `ASCII_ZERO` it validates offset digits.
 *
 */
const ASCII_NINE = 57;
/**
 * Number of hours in the 24-hour clock day.
 *
 * @remarks Intl hourCycle `h23` returns values below this boundary.
 *
 */
const HOURS_PER_DAY = 24;
/**
 * Canonical IANA identifier for the Nepal timezone.
 *
 * @remarks Intl and the IANA database use `Katmandu` in the canonical name.
 *
 */
const KATMANDU_TIME_ZONE = "Asia/Katmandu";
/**
 * Common English city spelling used for the Kathmandu timezone option.
 *
 * @remarks The canonical IANA identifier remains visible in option details.
 *
 */
const KATHMANDU_CITY_LABEL = "Kathmandu";
/**
 * Stable diagnostic for malformed Intl timezone offset components.
 *
 * @remarks Underlying Intl implementation details are not exposed to users.
 *
 */
const INVALID_INTL_OFFSET =
  "The runtime did not provide a valid timezone offset.";

/**
 * Resolved preference mode and timezone used for presentation.
 *
 * @remarks This is derived from the validated session preference and browser.
 *
 */
export interface EffectiveTimeZone {
  /**
   * Persisted preference mode.
   *
   * @remarks Automatic resolves from the browser on app focus; Manual is stable.
   *
   */
  readonly mode: TimeZonePreference["mode"];
  /**
   * Valid IANA timezone applied to formatting.
   *
   * @remarks It is never a fixed numeric offset.
   *
   */
  readonly zone: string;
  /**
   * Browser zone used to describe Automatic mode to the user.
   *
   * @remarks Invalid or unavailable browser detection resolves to UTC.
   *
   */
  readonly detectedZone: string;
}

/**
 * Detects and validates the browser's current IANA timezone.
 *
 * @remarks Access is guarded because privacy settings and incomplete Intl
 * runtimes may throw or return an unsupported value.
 *
 * @returns Browser timezone or UTC when detection is unavailable or invalid.
 *
 */
export function detectBrowserTimeZone(): string {
  try {
    const detected = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    const isDetectedZoneValid = isValidIanaTimeZone(detected);
    if (isDetectedZoneValid) return detected;
  } catch {
    return UTC_TIME_ZONE;
  }
  return UTC_TIME_ZONE;
}

/**
 * Resolves Automatic or Manual preference into one valid presentation zone.
 *
 * @remarks Automatic detection is evaluated when called, so travel/device
 * changes are reflected without persisting an offset or stale browser zone.
 *
 * @param preference - Validated user preference, or undefined before session load.
 *
 * @param detectedZone - Optional detected zone for deterministic unit tests.
 *
 * @returns Effective mode, zone, and validated browser zone.
 *
 */
export function resolveEffectiveTimeZone(
  preference: TimeZonePreference | undefined,
  detectedZone = detectBrowserTimeZone(),
): EffectiveTimeZone {
  const isDetectedZoneValid = isValidIanaTimeZone(detectedZone);
  const validDetectedZone = isDetectedZoneValid ? detectedZone : UTC_TIME_ZONE;
  const isManualPreference = preference?.mode === "manual";
  const hasValidManualZone =
    isManualPreference && isValidIanaTimeZone(preference.zone);

  if (hasValidManualZone) {
    return {
      mode: "manual",
      zone: preference.zone,
      detectedZone: validDetectedZone,
    };
  }
  return {
    mode: "automatic",
    zone: validDetectedZone,
    detectedZone: validDetectedZone,
  };
}

/**
 * Parses the timezone name returned by Intl into a signed minute offset.
 *
 * @remarks Intl's longOffset representation is `GMT`, `GMT+05:30`, or a
 * corresponding negative offset; parsing is string-based, not locale-fragile.
 *
 * @param offsetName - Timezone name part from an Intl formatter.
 *
 * @returns Signed offset minutes east of UTC.
 *
 * @throws {RangeError} If Intl returned an unexpected offset representation.
 *
 */
function parseIntlOffset(offsetName: string): number {
  const hasGmtPrefix = offsetName.startsWith(GMT_OFFSET_PREFIX);
  if (!hasGmtPrefix) {
    throw new RangeError(INVALID_INTL_OFFSET);
  }
  const offsetText = offsetName.slice(GMT_OFFSET_PREFIX.length);
  const isZeroOffset = offsetText.length === 0;
  if (isZeroOffset) return 0;
  return parseSignedOffsetText(offsetText);
}

/**
 * Reads sign and numeric components from an Intl offset name.
 *
 * @remarks It accepts whole-hour and colon-separated minute offsets.
 *
 * @param value - Signed offset text such as `-03:30`.
 *
 * @returns Signed offset minutes east of UTC.
 *
 * @throws {RangeError} If the sign, digits, or minute field is invalid.
 *
 */
function parseSignedOffsetText(value: string): number {
  const signCharacter = value.slice(0, OFFSET_SIGN_LENGTH);
  const isPositive = signCharacter === "+";
  const isNegative = signCharacter === "-";
  const hasInvalidSign = !isPositive && !isNegative;
  if (hasInvalidSign) throw new RangeError(INVALID_INTL_OFFSET);
  const components = splitSignedOffsetComponents(
    value.slice(OFFSET_SIGN_LENGTH),
  );
  if (components === null) throw new RangeError(INVALID_INTL_OFFSET);
  const hours = Number(components.hours);
  const minutes = Number(components.minutes);
  const isMinuteFieldValid = minutes < MINUTES_PER_HOUR;
  if (!isMinuteFieldValid) {
    throw new RangeError(
      "The runtime provided an invalid timezone minute offset.",
    );
  }
  const magnitude = hours * MINUTES_PER_HOUR + minutes;
  const sign = isNegative ? -1 : 1;
  return sign * magnitude;
}

/**
 * Text fields parsed from the hour and minute portions of an Intl offset.
 *
 * @remarks Numeric conversion happens after this structural split succeeds.
 *
 */
interface OffsetTextComponents {
  /**
   * Hour digits, excluding the leading sign.
   *
   * @remarks Whole-hour offsets contain no minute field.
   *
   */
  readonly hours: string;
  /**
   * Minute digits or zero for whole-hour offsets.
   *
   * @remarks The numeric value is checked against the minute range later.
   *
   */
  readonly minutes: string;
}

/**
 * Splits validated offset digits into hour and minute components.
 *
 * @remarks Long offsets use a colon; whole-hour offsets omit the minute field.
 *
 * @param value - Offset fields without the leading sign.
 *
 * @returns Numeric text fields or null when the representation is malformed.
 *
 */
function splitSignedOffsetComponents(
  value: string,
): OffsetTextComponents | null {
  const fields = value.split(":");
  const hasValidFieldCount =
    fields.length === 1 || fields.length === OFFSET_COMPONENT_COUNT;
  if (!hasValidFieldCount) return null;
  const hours = fields[0] ?? "";
  const minutes = fields[1] ?? "0";
  const hasNumericFields =
    containsOnlyDigits(hours) && containsOnlyDigits(minutes);
  if (!hasNumericFields) return null;
  return { hours, minutes };
}

/**
 * Checks that an offset component contains only ASCII decimal digits.
 *
 * @remarks Intl offset components use ASCII digits and are short bounded strings.
 *
 * @param value - Hour or minute component.
 *
 * @returns Whether every character is an ASCII digit.
 *
 */
function containsOnlyDigits(value: string): boolean {
  const hasDigits = value.length > 0;
  if (!hasDigits) return false;
  for (let index = 0; index < value.length; index += 1) {
    const characterCode = value.charCodeAt(index);
    const isDigit = characterCode >= ASCII_ZERO && characterCode <= ASCII_NINE;
    if (!isDigit) return false;
  }
  return true;
}

/**
 * Extracts the timezone's UTC offset, in minutes, for a specific instant.
 *
 * @remarks A date-specific Intl formatter accounts for daylight-saving changes
 * and non-hour offsets; the result is never stored as the timezone identity.
 *
 * @param instant - Instant for which the offset is required.
 *
 * @param timeZone - Valid IANA timezone identifier.
 *
 * @returns Signed offset minutes east of UTC.
 *
 * @throws {RangeError} If the instant, timezone or Intl offset is invalid.
 *
 */
export function getTimeZoneOffsetMinutes(
  instant: Date,
  timeZone: string,
): number {
  const isInstantValid = Number.isFinite(instant.getTime());
  const isZoneValid = isValidIanaTimeZone(timeZone);
  const isInputValid = isInstantValid && isZoneValid;
  if (!isInputValid) {
    throw new RangeError("A valid instant and IANA timezone are required.");
  }
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "longOffset",
  });
  const offsetPart = formatter
    .formatToParts(instant)
    .find((part) => part.type === "timeZoneName")?.value;
  const hasOffsetPart = offsetPart !== undefined;
  if (!hasOffsetPart) {
    throw new RangeError("The runtime did not provide a timezone offset.");
  }
  return parseIntlOffset(offsetPart);
}

/**
 * Formats signed offset minutes using a stable UTC label.
 *
 * @remarks Labels are for current presentation only and never become preference values.
 *
 * @param offsetMinutes - Signed minutes east of UTC.
 *
 * @returns A label such as `UTC-03:00` or `UTC+05:45`.
 *
 */
export function formatUtcOffset(offsetMinutes: number): string {
  const isNegativeOffset = offsetMinutes < 0;
  const sign = isNegativeOffset ? "-" : "+";
  const absoluteMinutes = Math.abs(offsetMinutes);
  const hours = Math.floor(absoluteMinutes / MINUTES_PER_HOUR);
  const minutes = absoluteMinutes % MINUTES_PER_HOUR;
  const hourLabel = String(hours).padStart(OFFSET_COMPONENT_WIDTH, "0");
  const minuteLabel = String(minutes).padStart(OFFSET_COMPONENT_WIDTH, "0");
  return `UTC${sign}${hourLabel}:${minuteLabel}`;
}

/**
 * Builds a compact city label from the final IANA path segment.
 *
 * @remarks The full identifier remains available as secondary text and search data.
 *
 * @param timeZone - IANA timezone identifier.
 *
 * @returns Human-readable city or region segment.
 *
 */
export function getTimeZoneCityLabel(timeZone: string): string {
  const isKathmanduIdentifier = timeZone === KATMANDU_TIME_ZONE;
  if (isKathmanduIdentifier) return KATHMANDU_CITY_LABEL;
  const finalSegment = timeZone.split("/").at(-1);
  const hasFinalSegment = finalSegment !== undefined;
  const displaySegment = hasFinalSegment ? finalSegment : timeZone;
  return displaySegment.replaceAll("_", " ");
}

/**
 * Returns the currently supported IANA timezone identifiers.
 *
 * @remarks The runtime's timezone database is authoritative for what Intl can format.
 *
 * @returns Supported named timezones including UTC.
 *
 */
export function listSupportedTimeZones(): readonly string[] {
  return getSupportedIanaTimeZones();
}

/**
 * Resolves the locale-friendly local hour for an absolute instant.
 *
 * @remarks The selected timezone, not the host machine's local zone, supplies the hour.
 *
 * @param instant - Absolute instant to inspect.
 *
 * @param timeZone - IANA timezone used for local calendar parts.
 *
 * @returns Hour from 0 through 23 in the requested timezone.
 *
 * @throws {RangeError} If the runtime cannot return a valid local hour.
 *
 */
export function getHourInTimeZone(instant: Date, timeZone: string): number {
  const hourPart = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(instant)
    .find((part) => part.type === "hour")?.value;
  const hour = Number(hourPart);
  const isHourValid =
    Number.isInteger(hour) && hour >= 0 && hour < HOURS_PER_DAY;
  if (!isHourValid) {
    throw new RangeError("The runtime did not provide a valid local hour.");
  }
  return hour;
}
