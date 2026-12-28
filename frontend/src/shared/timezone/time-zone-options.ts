import { isValidIanaTimeZone } from "@nexsignvault/validation/time";

import {
  formatUtcOffset,
  getTimeZoneCityLabel,
  getTimeZoneOffsetMinutes,
  listSupportedTimeZones,
} from "@/shared/timezone/time-zone.js";

/**
 * Sentinel value representing browser-following timezone mode in the selector.
 *
 * @remarks It is not a timezone identifier and maps to Automatic preference mode.
 *
 */
export const AUTOMATIC_TIME_ZONE_VALUE = "automatic";
/**
 * Maximum offset hour supported by current civil timezone rules.
 *
 * @remarks IANA civil offsets do not extend beyond fourteen hours from UTC.
 *
 */
const MAXIMUM_OFFSET_HOUR = 14;
/**
 * Maximum minute field in a numeric UTC offset.
 *
 * @remarks Offset fields range from zero through fifty-nine minutes.
 *
 */
const MAXIMUM_OFFSET_MINUTE = 59;
/**
 * Minutes in one hour used to convert a parsed offset to signed minutes.
 *
 * @remarks The resulting number is search metadata, not a zone identity.
 *
 */
const MINUTES_PER_HOUR = 60;
/**
 * Maximum size of an unprefixed numeric hour/minute offset query.
 *
 * @remarks Values support forms such as `-3`, `+0545`, and `+05:45`.
 *
 */
const MAXIMUM_OFFSET_DIGITS = 4;
/**
 * Number of minute digits in compact numeric offset search forms.
 *
 * @remarks Compact offsets use two trailing minute digits when present.
 *
 */
const OFFSET_MINUTE_DIGITS = 2;
/**
 * Number of colon-separated fields in an offset including minutes.
 *
 * @remarks The parser accepts either one whole-hour or two colon-separated parts.
 *
 */
const OFFSET_COMPONENT_COUNT = 2;
/**
 * Number of leading characters in the UTC/GMT offset labels.
 *
 * @remarks It removes the three-letter prefix before offset parsing.
 *
 */
const OFFSET_LABEL_PREFIX_LENGTH = 3;
/**
 * First ASCII decimal digit code point.
 *
 * @remarks Offset parsing accepts only ASCII numeric digits.
 *
 */
const ASCII_ZERO = 48;
/**
 * Last ASCII decimal digit code point.
 *
 * @remarks Together with ASCII_ZERO it bounds ASCII digit validation.
 *
 */
const ASCII_NINE = 57;

/**
 * Searchable option metadata for the settings timezone combobox.
 *
 * @remarks Search terms include localized city text, region path and computed offset.
 *
 */
export interface TimeZoneOption {
  /**
   * Preference value submitted when the option is selected.
   *
   * @remarks Manual values are IANA identifiers; Automatic uses a sentinel.
   *
   */
  readonly value: string;
  /**
   * Primary user-visible option label.
   *
   * @remarks It contains the dynamically computed offset and city segment.
   *
   */
  readonly label: string;
  /**
   * IANA identifier or detected zone shown as secondary context.
   *
   * @remarks The identifier also stays available to assistive technology.
   *
   */
  readonly description: string;
  /**
   * Normalized city, region, zone and offset lookup terms.
   *
   * @remarks The index is built once for the current locale and displayed instant.
   *
   */
  readonly searchText: string;
  /**
   * Current offset minutes east of UTC.
   *
   * @remarks Offset values are display metadata and never become preference values.
   *
   */
  readonly offsetMinutes: number;
}

/**
 * Inputs used to build the complete timezone selector option catalog.
 *
 * @remarks Copy comes from application locales while zone data comes from Intl.
 *
 */
export interface CreateTimeZoneOptionsInput {
  /**
   * Localized Automatic mode label.
   *
   * @remarks It identifies the option that follows browser timezone detection.
   *
   */
  readonly automaticLabel: string;
  /**
   * Localized label introducing the detected timezone identifier.
   *
   * @remarks It distinguishes the detected zone from the saved preference mode.
   *
   */
  readonly timeZoneLabel: string;
  /**
   * Instant used to calculate current daylight-saving offsets.
   *
   * @remarks The option values themselves remain stable IANA names.
   *
   */
  readonly instant: Date;
  /**
   * Validated browser timezone shown for Automatic mode.
   *
   * @remarks Invalid values are resolved to UTC before this helper is called.
   *
   */
  readonly detectedZone: string;
}

/**
 * Inputs used to search and paginate timezone options.
 *
 * @remarks AsyncSelect owns debounce, request ordering and keyboard interaction.
 *
 */
export interface SearchTimeZoneOptionsInput {
  /**
   * Complete zone catalog built for the displayed instant.
   *
   * @remarks It includes the Automatic option and all runtime-supported IANA zones.
   *
   */
  readonly options: readonly TimeZoneOption[];
  /**
   * Debounced search text entered by the user.
   *
   * @remarks City, region, identifier and UTC offset forms are matched.
   *
   */
  readonly search: string;
  /**
   * One-based page requested by AsyncSelect.
   *
   * @remarks The first page is one.
   *
   */
  readonly page: number;
  /**
   * Maximum number of matches returned in this page.
   *
   * @remarks The caller chooses this to keep list rendering bounded.
   *
   */
  readonly pageSize: number;
}

/**
 * One matching timezone option page for AsyncSelect.
 *
 * @remarks `totalPages` describes the filtered result set, not the full catalog.
 *
 */
export interface TimeZoneOptionPage {
  /**
   * Options for the requested page.
   *
   * @remarks They preserve the stable catalog order.
   *
   */
  readonly options: readonly TimeZoneOption[];
  /**
   * Number of pages for the current search term.
   *
   * @remarks Zero means no matching options.
   *
   */
  readonly totalPages: number;
}

/**
 * Builds Automatic and manual options with offsets calculated for this instant.
 *
 * @remarks Option values use IANA identifiers; offsets are only presentational.
 *
 * @param input - Localized labels, detected zone and instant for offsets.
 *
 * @param input.automaticLabel - Localized Automatic mode name.
 *
 * @param input.timeZoneLabel - Localized timezone identifier label.
 *
 * @param input.instant - Instant used to calculate offsets.
 *
 * @param input.detectedZone - Browser zone shown by Automatic mode.
 *
 * @returns Search-indexed options in stable identifier order.
 *
 */
export function createTimeZoneOptions({
  automaticLabel,
  timeZoneLabel,
  instant,
  detectedZone,
}: CreateTimeZoneOptionsInput): readonly TimeZoneOption[] {
  const automaticOffsetMinutes = getTimeZoneOffsetMinutes(
    instant,
    detectedZone,
  );
  const automaticOffset = formatUtcOffset(automaticOffsetMinutes);
  const automatic: TimeZoneOption = {
    value: AUTOMATIC_TIME_ZONE_VALUE,
    label: `${automaticLabel} — ${detectedZone}`,
    description: `${timeZoneLabel}: ${detectedZone} (${automaticOffset})`,
    searchText: normalizeTimeZoneSearch(
      `${automaticLabel} ${detectedZone} ${getTimeZoneCityLabel(detectedZone)} ${automaticOffset}`,
    ),
    offsetMinutes: automaticOffsetMinutes,
  };
  const zones = listSupportedTimeZones().map((zone) =>
    createZoneOption(zone, instant),
  );
  return [automatic, ...zones];
}

/**
 * Builds one manual timezone entry with an offset for the requested instant.
 *
 * @remarks City and region terms derive from the stable IANA path segments.
 *
 * @param zone - Supported IANA identifier.
 *
 * @param instant - Instant used for the current offset calculation.
 *
 * @returns Searchable option with display-only UTC offset.
 *
 */
function createZoneOption(zone: string, instant: Date): TimeZoneOption {
  const offsetMinutes = getTimeZoneOffsetMinutes(instant, zone);
  const offset = formatUtcOffset(offsetMinutes);
  const city = getTimeZoneCityLabel(zone);
  const regionTerms = zone.replaceAll("/", " ");
  const gmtOffset = offset.replace("UTC", "GMT");
  return {
    value: zone,
    label: `(${offset}) ${city}`,
    description: zone,
    searchText: normalizeTimeZoneSearch(
      `${zone} ${city} ${regionTerms} ${offset} ${gmtOffset}`,
    ),
    offsetMinutes,
  };
}

/**
 * Filters and pages timezone options for the public asynchronous select.
 *
 * @remarks Numeric offset searches compare the current calculated offset exactly.
 *
 * @param input - Catalog, query text and requested page bounds.
 *
 * @param input.options - Complete timezone catalog.
 *
 * @param input.search - Debounced text query.
 *
 * @param input.page - One-based result page.
 *
 * @param input.pageSize - Maximum options returned in this page.
 *
 * @returns Matching option page and its total page count.
 *
 */
export function searchTimeZoneOptions({
  options,
  search,
  page,
  pageSize,
}: SearchTimeZoneOptionsInput): TimeZoneOptionPage {
  const normalizedSearch = normalizeTimeZoneSearch(search);
  const numericOffset = parseUtcOffsetSearch(search);
  const canonicalZone = resolveSearchZoneIdentifier(search);
  const matching = options.filter((option) =>
    matchesTimeZoneSearch({
      option,
      normalizedSearch,
      numericOffset,
      canonicalZone,
    }),
  );
  const start = (page - 1) * pageSize;
  const totalPages = Math.ceil(matching.length / pageSize);
  return {
    options: matching.slice(start, start + pageSize),
    totalPages,
  };
}

/**
 * Inputs used to compare one timezone option with normalized search metadata.
 *
 * @remarks Canonical aliases and numeric offsets are derived before filtering.
 *
 */
interface TimeZoneSearchMatchInput {
  /**
   * Candidate timezone option.
   *
   * @remarks Its index includes city, region, identifier and current offset.
   *
   */
  readonly option: TimeZoneOption;
  /**
   * Normalized text query.
   *
   * @remarks Empty text matches every catalog entry.
   *
   */
  readonly normalizedSearch: string;
  /**
   * Parsed numeric offset query, if present.
   *
   * @remarks It is compared with the offset calculated for this instant.
   *
   */
  readonly numericOffset: number | null;
  /**
   * Canonical IANA name for a valid identifier search.
   *
   * @remarks Aliases search the canonical catalog entry.
   *
   */
  readonly canonicalZone: string | null;
}

/**
 * Checks text, alias and offset matches for one option.
 *
 * @remarks The option's source IANA identity remains unchanged by search.
 *
 * @param input - Option and normalized search predicates.
 *
 * @param input.option - Candidate catalog entry.
 *
 * @param input.normalizedSearch - Lowercase query text.
 *
 * @param input.numericOffset - Parsed UTC offset query.
 *
 * @param input.canonicalZone - Canonicalized IANA identifier query.
 *
 * @returns Whether the option matches any active search predicate.
 *
 */
function matchesTimeZoneSearch({
  option,
  normalizedSearch,
  numericOffset,
  canonicalZone,
}: TimeZoneSearchMatchInput): boolean {
  const isEmptySearch = normalizedSearch.length === 0;
  const matchesText = option.searchText.includes(normalizedSearch);
  const matchesOffset =
    numericOffset !== null && option.offsetMinutes === numericOffset;
  const matchesCanonicalZone =
    canonicalZone !== null && option.value === canonicalZone;
  return isEmptySearch || matchesText || matchesOffset || matchesCanonicalZone;
}

/**
 * Normalizes search text while keeping timezone path segments searchable.
 *
 * @remarks Matching uses a stable English lowercase operation, independent of UI locale.
 *
 * @param value - User-entered or indexed text.
 *
 * @returns Lowercase text with underscores rendered as spaces.
 *
 */
function normalizeTimeZoneSearch(value: string): string {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .split(" ")
    .filter(Boolean)
    .join(" ")
    .trim();
}

/**
 * Resolves a search term that is a supported alias to its canonical IANA value.
 *
 * @remarks Intl canonicalization lets valid aliases search the canonical catalog entry.
 *
 * @param search - User-entered timezone identifier or city text.
 *
 * @returns Canonical timezone identifier, or null when the term is not a zone.
 *
 */
function resolveSearchZoneIdentifier(search: string): string | null {
  const isSupportedZone = isValidIanaTimeZone(search.trim());
  if (!isSupportedZone) return null;
  const canonical = new Intl.DateTimeFormat("en-US", {
    timeZone: search.trim(),
  }).resolvedOptions().timeZone;
  const hasCanonicalName = canonical.length > 0;
  return hasCanonicalName ? canonical : null;
}

/**
 * Removes a recognized label prefix from an offset search.
 *
 * @remarks Only `UTC` and `GMT` prefixes are treated as offset labels.
 *
 * @param value - Normalized search text.
 *
 * @returns Signed numeric offset text or null when no offset sign is present.
 *
 */
function removeOffsetPrefix(value: string): string | null {
  const normalized = value.trim().toUpperCase();
  const hasUtcPrefix = normalized.startsWith("UTC");
  const hasGmtPrefix = normalized.startsWith("GMT");
  const hasKnownPrefix = hasUtcPrefix || hasGmtPrefix;
  const withoutPrefix = hasKnownPrefix
    ? normalized.slice(OFFSET_LABEL_PREFIX_LENGTH).trim()
    : normalized;
  const firstCharacter = withoutPrefix.slice(0, 1);
  const hasSign = firstCharacter === "+" || firstCharacter === "-";
  return hasSign ? withoutPrefix : null;
}

/**
 * Parsed sign and numeric components from one signed offset query.
 *
 * @remarks The sign represents directions east of UTC; hours and minutes are
 * already validated by the offset parser.
 *
 */
interface OffsetComponents {
  /**
   * Direction of the offset from UTC.
   *
   * @remarks Negative values are west of UTC and positive values are east.
   *
   */
  readonly sign: -1 | 1;
  /**
   * Whole hour component of the offset.
   *
   * @remarks The value is a non-negative parsed integer.
   *
   */
  readonly hours: number;
  /**
   * Minute component of the offset.
   *
   * @remarks The value is a non-negative parsed integer, bounded by 59.
   *
   */
  readonly minutes: number;
}

/**
 * Text hour and minute fields from one signed numeric offset.
 *
 * @remarks Numeric conversion occurs only after both fields are parsed.
 *
 */
interface OffsetTextFields {
  /**
   * Hour field without its leading sign.
   *
   * @remarks It is one or two ASCII digits.
   *
   */
  readonly hourText: string;
  /**
   * Minute field.
   *
   * @remarks Whole-hour input receives the zero-minute value.
   *
   */
  readonly minuteText: string;
}

/**
 * Splits colon-delimited or compact offset digits into hour and minute text.
 *
 * @remarks Compact values with at most two digits represent whole hours.
 *
 * @param unsignedText - Offset digits without their sign.
 *
 * @returns Parsed text fields or null when their shape is invalid.
 *
 */
function splitOffsetDigits(unsignedText: string): OffsetTextFields | null {
  const hasColonSeparator = unsignedText.includes(":");
  if (hasColonSeparator) return splitColonOffset(unsignedText);
  return splitCompactOffset(unsignedText);
}

/**
 * Splits an offset with an explicit colon separator.
 *
 * @remarks The colon form separates the hour and minute fields explicitly.
 *
 * @param value - Unsigned offset text containing one colon.
 *
 * @returns Hour/minute fields or null when either field is malformed.
 *
 */
function splitColonOffset(value: string): OffsetTextFields | null {
  const fields = value.split(":");
  const hasExpectedFields = fields.length === OFFSET_COMPONENT_COUNT;
  if (!hasExpectedFields) return null;
  const hourText = fields[0] ?? "";
  const minuteText = fields[1] ?? "";
  const hasValidHourWidth =
    hourText.length >= 1 && hourText.length <= OFFSET_MINUTE_DIGITS;
  const hasValidMinuteWidth = minuteText.length === OFFSET_MINUTE_DIGITS;
  const hasValidWidths = hasValidHourWidth && hasValidMinuteWidth;
  return hasValidWidths ? { hourText, minuteText } : null;
}

/**
 * Splits a compact numeric UTC offset.
 *
 * @remarks Minute digits occupy the final two positions without a colon.
 *
 * @param value - Unsigned one-to-four digit offset.
 *
 * @returns Hour/minute fields or null when its width is invalid.
 *
 */
function splitCompactOffset(value: string): OffsetTextFields | null {
  const hasAllowedWidth =
    value.length >= 1 && value.length <= MAXIMUM_OFFSET_DIGITS;
  if (!hasAllowedWidth) return null;
  const hasMinuteField = value.length > OFFSET_MINUTE_DIGITS;
  if (!hasMinuteField) return { hourText: value, minuteText: "0" };
  return {
    hourText: value.slice(0, -OFFSET_MINUTE_DIGITS),
    minuteText: value.slice(-OFFSET_MINUTE_DIGITS),
  };
}

/**
 * Parses hour and minute values from signed offset text.
 *
 * @remarks It accepts whole-hour, colon-delimited and compact numeric forms.
 *
 * @param offsetText - Signed input such as `+05:45` or `-3`.
 *
 * @returns Parsed sign and components, or null for malformed input.
 *
 */
function parseOffsetComponents(offsetText: string): OffsetComponents | null {
  const signCharacter = offsetText.slice(0, 1);
  const isPositive = signCharacter === "+";
  const isNegative = signCharacter === "-";
  const isRecognizedSign = isPositive || isNegative;
  if (!isRecognizedSign) return null;
  const unsignedText = offsetText.slice(1);
  const parsedDigits = splitOffsetDigits(unsignedText);
  if (parsedDigits === null) return null;
  const { hourText, minuteText } = parsedDigits;
  const hasOnlyDigits =
    containsOnlyAsciiDigits(hourText) && containsOnlyAsciiDigits(minuteText);
  if (!hasOnlyDigits) return null;
  return {
    sign: isNegative ? -1 : 1,
    hours: Number(hourText),
    minutes: Number(minuteText),
  };
}

/**
 * Parses a signed UTC/GMT offset query such as `-3`, `UTC+05:30`, or `+0545`.
 *
 * @remarks The result filters current option offsets and is never stored as a zone.
 *
 * @param query - Search text entered by the user.
 *
 * @returns Signed offset minutes east of UTC, or null for non-offset text.
 *
 */
function parseUtcOffsetSearch(query: string): number | null {
  const offsetText = removeOffsetPrefix(query);
  if (offsetText === null) return null;
  const parsed = parseOffsetComponents(offsetText);
  if (parsed === null) return null;
  const isMinuteRangeValid = parsed.minutes <= MAXIMUM_OFFSET_MINUTE;
  const isOffsetWithinRange =
    parsed.hours < MAXIMUM_OFFSET_HOUR ||
    (parsed.hours === MAXIMUM_OFFSET_HOUR && parsed.minutes === 0);
  const isComponentRangeValid = isMinuteRangeValid && isOffsetWithinRange;
  if (!isComponentRangeValid) return null;
  return parsed.sign * (parsed.hours * MINUTES_PER_HOUR + parsed.minutes);
}

/**
 * Checks whether a string consists only of ASCII decimal digits.
 *
 * @remarks Offset input is small and bounded, so a simple code-point loop suffices.
 *
 * @param value - Numeric text to inspect.
 *
 * @returns Whether every character is an ASCII digit.
 *
 */
function containsOnlyAsciiDigits(value: string): boolean {
  const hasDigitCharacters = value.length > 0;
  if (!hasDigitCharacters) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const isAsciiDigit = code >= ASCII_ZERO && code <= ASCII_NINE;
    if (!isAsciiDigit) return false;
  }
  return true;
}
