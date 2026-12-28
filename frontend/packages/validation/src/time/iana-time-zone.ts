/**
 * Length of the UTC or GMT prefix stripped before offset validation.
 *
 * @remarks The prefix is not part of the numeric offset sign or digits.
 *
 */
const OFFSET_PREFIX_LENGTH = 3;
/**
 * Number of colon-separated fields in an offset with minutes.
 *
 * @remarks Compact offset forms have one field.
 *
 */
const OFFSET_PART_COUNT = 2;
/**
 * Width of a two-digit minute field.
 *
 * @remarks Compact offsets also use two trailing minute digits.
 *
 */
const OFFSET_FIELD_WIDTH = 2;
/**
 * Maximum width of one compact offset field.
 *
 * @remarks This allows compact hour-and-minute forms.
 *
 */
const MAXIMUM_OFFSET_FIELD_WIDTH = 4;
/**
 * Checks whether text contains only ASCII decimal digits.
 *
 * @remarks Lexicographic comparison accepts only the ASCII digit range.
 *
 * @param value - Numeric candidate text.
 *
 * @returns Whether every character is an ASCII digit.
 *
 */
function isAsciiDigits(value: string): boolean {
  const hasCharacters = value.length > 0;
  if (!hasCharacters) return false;
  for (const character of value) {
    const isAtLeastZero = character >= "0";
    const isAtMostNine = character <= "9";
    const isDigit = isAtLeastZero && isAtMostNine;
    if (!isDigit) return false;
  }
  return true;
}

/**
 * Checks whether an identifier uses a fixed numeric UTC/GMT offset.
 *
 * @remarks Some runtimes accept strings such as `-03:00` as Intl zones; the
 * explicit structural check rejects them because they are not IANA identities.
 *
 * @param value - Candidate timezone identifier.
 *
 * @returns Whether the text is a fixed offset rather than an IANA name.
 *
 */
function isFixedOffsetIdentifier(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  const hasUtcPrefix = normalized.startsWith("UTC");
  const hasGmtPrefix = normalized.startsWith("GMT");
  const hasKnownPrefix = hasUtcPrefix || hasGmtPrefix;
  const hasPrefix = hasKnownPrefix && normalized.length > OFFSET_PREFIX_LENGTH;
  const offsetText = hasPrefix
    ? normalized.slice(OFFSET_PREFIX_LENGTH)
    : normalized;
  const firstCharacter = offsetText.slice(0, 1);
  const isPositive = firstCharacter === "+";
  const isNegative = firstCharacter === "-";
  const hasSign = isPositive || isNegative;
  if (!hasSign) return false;
  const fields = offsetText.slice(1).split(":");
  return areOffsetFieldsValid(fields);
}

/**
 * Checks date offset fields for valid structural shapes.
 *
 * @remarks Widths and digit-only content are validated independently.
 *
 * @param fields - Offset fields split from the signed text.
 *
 * @returns Whether the fields form a numeric offset literal.
 *
 */
function areOffsetFieldsValid(fields: readonly string[]): boolean {
  const hasFieldCount =
    fields.length === 1 || fields.length === OFFSET_PART_COUNT;
  if (!hasFieldCount) return false;
  const hourText = fields[0] ?? "";
  const minuteText = fields[1];
  const hasValidWidths = areOffsetWidthsValid(hourText, minuteText);
  if (!hasValidWidths) return false;
  return areOffsetDigitsValid(hourText, minuteText);
}

/**
 * Checks widths of offset fields before digit validation.
 *
 * @remarks Minute fields are optional for compact whole-hour offsets.
 *
 * @param hourText - Hour component text.
 *
 * @param minuteText - Optional minute component text.
 *
 * @returns Whether all present field widths are valid.
 *
 */
function areOffsetWidthsValid(
  hourText: string,
  minuteText: string | undefined,
): boolean {
  const hasHourWidth =
    hourText.length >= 1 && hourText.length <= MAXIMUM_OFFSET_FIELD_WIDTH;
  const hasMinute = minuteText !== undefined;
  const hasMinuteWidth = hasMinute
    ? minuteText.length === OFFSET_FIELD_WIDTH
    : true;
  return hasHourWidth && hasMinuteWidth;
}

/**
 * Checks digit-only content of present offset fields.
 *
 * @remarks Absent minute text is valid for whole-hour offsets.
 *
 * @param hourText - Hour component text.
 *
 * @param minuteText - Optional minute component text.
 *
 * @returns Whether all present fields contain only ASCII digits.
 *
 */
function areOffsetDigitsValid(
  hourText: string,
  minuteText: string | undefined,
): boolean {
  const hasHourDigits = isAsciiDigits(hourText);
  const hasMinute = minuteText !== undefined;
  const hasMinuteDigits = hasMinute ? isAsciiDigits(minuteText) : true;
  return hasHourDigits && hasMinuteDigits;
}

/**
 * Checks whether a string is accepted as an IANA timezone by the active ICU.
 *
 * @remarks
 * Offset-like values are not accepted as timezone identities. UTC is included
 * explicitly because some runtimes omit it from the supported-values list.
 *
 * @param value - Untrusted timezone identifier.
 *
 * @returns Whether Intl accepts the value as a named timezone.
 *
 */
export function isValidIanaTimeZone(value: string): boolean {
  const trimmed = value.trim();
  const isNonempty = trimmed.length > 0;
  const isFixedOffset = isFixedOffsetIdentifier(trimmed);
  const isCandidate = isNonempty && !isFixedOffset;
  if (!isCandidate) {
    return false;
  }
  try {
    const resolved = new Intl.DateTimeFormat("en-US", {
      timeZone: value,
    }).resolvedOptions().timeZone;
    return resolved.length > 0;
  } catch {
    return false;
  }
}

/**
 * Returns the runtime's supported named IANA zones with UTC included.
 *
 * @remarks
 * The list comes from the current Intl timezone database and excludes fixed
 * numeric offsets, which are not stable regional timezone identities.
 *
 * @returns Stable, unique IANA identifiers supported by the runtime.
 *
 */
export function getSupportedIanaTimeZones(): readonly string[] {
  const hasSupportedValues = typeof Intl.supportedValuesOf === "function";
  const supportedValues = hasSupportedValues
    ? Intl.supportedValuesOf("timeZone")
    : [
        "America/Los_Angeles",
        "America/New_York",
        "America/Sao_Paulo",
        "Asia/Kathmandu",
        "Asia/Kolkata",
        "Asia/Tokyo",
        "Australia/Adelaide",
        "Australia/Sydney",
        "Europe/London",
        "Europe/Paris",
      ];
  return [...new Set(["UTC", ...supportedValues])].sort((left, right) =>
    left.localeCompare(right),
  );
}
