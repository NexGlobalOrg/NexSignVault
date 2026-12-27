import {
  dateOnlySchema,
  utcTimestampSchema,
} from "@nexsignvault/validation/time";

import type {
  NexSignVaultLanguage,
  NexSignVaultTranslationKey,
} from "@/i18n/resources.js";
import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";

/**
 * Number of bytes in one kibibyte.
 *
 * @remarks
 * Binary units match the document upload limit and size-filter copy.
 *
 */
const KIBIBYTE = 1024;
/**
 * Number of bytes in one mebibyte.
 *
 * @remarks
 * It is derived from the shared binary byte multiplier.
 *
 */
const MEBIBYTE = KIBIBYTE * KIBIBYTE;
/**
 * Number of bytes in one gibibyte.
 *
 * @remarks
 * It bounds the largest unit offered by the file-size formatter.
 *
 */
const GIBIBYTE = MEBIBYTE * KIBIBYTE;
/**
 * Factor used to round file-size values to one decimal place.
 *
 * @remarks
 * Rounding drives unit promotion near the next binary unit boundary.
 *
 */
const DECIMAL_ROUNDING_FACTOR = 10;
/**
 * Options for the shared medium date and short time display.
 *
 * @remarks
 * Created and updated timestamps use one consistent presentation style.
 *
 */
const MEDIUM_DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  dateStyle: "medium",
  timeStyle: "short",
};
/**
 * Options for the dashboard's long date heading.
 *
 * @remarks
 * Weekday, day, month, and year appear in the selected interface language.
 *
 */
const LONG_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
};
/**
 * Options for presenting a calendar date without converting it through a zone.
 *
 * @remarks
 * Date-only values are formatted at UTC noon to retain their calendar fields.
 *
 */
const UTC_NOON_HOUR = 12;
/**
 * Options for presenting date-only calendar values without a zone shift.
 *
 * @remarks UTC anchors the string's calendar fields; it does not describe an instant.
 *
 */
const DATE_ONLY_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
};
/**
 * Cache of locale- and zone-specific absolute timestamp formatters.
 *
 * @remarks
 * Table cells and collection mappers reuse the same Intl formatter configuration.
 *
 */
/**
 * Cache for repeated locale/timezone date-time formatting calls.
 *
 * @remarks Each entry is created with an explicit IANA timezone.
 *
 */
const dateTimeFormatterCache = new Map<string, Intl.DateTimeFormat>();
/**
 * Localized fallback label for file types without a dedicated mapped label.
 *
 * @remarks
 * It prevents raw MIME values from reaching user-facing metadata.
 *
 */
const GENERIC_FILE_TYPE_KEY: NexSignVaultTranslationKey =
  "common:fileTypes.file";
/**
 * MIME type identifying PDF documents.
 *
 * @remarks
 * It keys the localized PDF label without repeating the literal.
 *
 */
const PDF_MIME_TYPE = "application/pdf";
/**
 * Known MIME types mapped to localized file-type labels.
 *
 * @remarks
 * Only user-facing types belong here; unknown values use the generic fallback.
 *
 */
const FILE_TYPE_KEYS: Readonly<Record<string, NexSignVaultTranslationKey>> = {
  [PDF_MIME_TYPE]: "common:fileTypes.pdf",
};
/**
 * Translation keys for binary file-size unit labels.
 *
 * @remarks
 * Each unit key is declared once for boundary promotion and direct selection.
 *
 */
const FILE_SIZE_LABEL_KEYS = {
  byte: "common:fileSize.byte",
  gibibyte: "common:fileSize.gibibyte",
  kibibyte: "common:fileSize.kibibyte",
  mebibyte: "common:fileSize.mebibyte",
} as const;

/**
 * Describes the chosen file-size unit, value, and precision.
 *
 * @remarks
 * Presentation components render this resolved shape without re-evaluating
 * unit boundaries.
 *
 */
interface FileSizeDisplay {
  /**
   * Maximum decimal places allowed for the formatted unit value.
   *
   * @remarks
   * Bytes stay whole while binary units use one decimal place.
   *
   */
  readonly fractionDigits: number;
  /**
   * Translation key identifying the unit symbol.
   *
   * @remarks
   * Unit labels remain localized through the shared resources.
   *
   */
  readonly labelKey: NexSignVaultTranslationKey;
  /**
   * Numeric value expressed in the selected unit.
   *
   * @remarks
   * The value is formatted later with locale-aware number rules.
   *
   */
  readonly value: number;
}

/**
 * Formats a number using the active interface locale.
 *
 * @remarks
 * Grouping separators and decimal marks follow the selected language.
 *
 * @param value - Numeric value to format.
 *
 * @param language - Active NexSignVault locale.
 *
 * @param options - Optional Intl number-formatting options.
 *
 * @returns Locale-formatted numeric text.
 *
 */
export function formatNumber(
  value: number,
  language: NexSignVaultLanguage,
  options: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(language, options).format(value);
}

/**
 * Gets the cached formatter for one explicit locale and timezone pair.
 *
 * @remarks Table rows reuse the Intl instance to avoid per-cell construction.
 *
 * @param language - Active NexSignVault locale.
 *
 * @param timeZone - Effective IANA timezone preference.
 *
 * @returns Locale-aware formatter with explicit timezone behavior.
 *
 */
function getDateTimeFormatter(
  language: NexSignVaultLanguage,
  timeZone: string,
): Intl.DateTimeFormat {
  const key = `${language}\u0000${timeZone}`;
  const cachedFormatter = dateTimeFormatterCache.get(key);
  const hasCachedFormatter = cachedFormatter !== undefined;
  if (hasCachedFormatter) return cachedFormatter;
  const formatter = new Intl.DateTimeFormat(language, {
    ...MEDIUM_DATE_TIME_OPTIONS,
    timeZone,
  });
  dateTimeFormatterCache.set(key, formatter);
  return formatter;
}

/**
 * Formats an API absolute timestamp in the selected locale and timezone.
 *
 * @remarks
 * The input is validated as a UTC-Z instant; formatting never changes the
 * original wire value or relies on the host machine's local timezone.
 *
 * @param timestamp - Canonical UTC timestamp returned by the API.
 *
 * @param language - Active NexSignVault locale.
 *
 * @param timeZone - Effective IANA timezone preference.
 *
 * @returns Locale-formatted date and time text for the selected zone.
 *
 */
export function formatDateTime(
  timestamp: string,
  language: NexSignVaultLanguage,
  timeZone: string,
): string {
  const utcTimestamp = utcTimestampSchema.parse(timestamp);
  return getDateTimeFormatter(language, timeZone).format(
    new Date(utcTimestamp),
  );
}

/**
 * Formats a date-only value without converting its calendar day.
 *
 * @remarks
 * A date-only value is not an instant; UTC is used only to hold its calendar
 * fields stable while Intl supplies locale-specific wording.
 *
 * @param dateOnly - Valid `YYYY-MM-DD` calendar value.
 *
 * @param language - Active NexSignVault locale.
 *
 * @returns Locale-formatted calendar date with no timezone shift.
 *
 */
export function formatDateOnly(
  dateOnly: string,
  language: NexSignVaultLanguage,
): string {
  const validDate = dateOnlySchema.parse(dateOnly);
  const [yearText, monthText, dayText] = validDate.split("-");
  const stableCalendarDate = new Date(
    Date.UTC(
      Number(yearText),
      Number(monthText) - 1,
      Number(dayText),
      UTC_NOON_HOUR,
    ),
  );
  return new Intl.DateTimeFormat(language, DATE_ONLY_OPTIONS).format(
    stableCalendarDate,
  );
}

/**
 * Formats the dashboard heading date for one absolute instant.
 *
 * @remarks The selected timezone, not the host machine's local zone, supplies
 * the local calendar day shown in the heading.
 *
 * @param instant - Absolute instant to display.
 *
 * @param language - Active NexSignVault locale.
 *
 * @param timeZone - Explicit IANA timezone for local calendar parts.
 *
 * @returns Locale-formatted, uppercase long date text.
 *
 */
export function formatLongDate(
  instant: Date,
  language: NexSignVaultLanguage,
  timeZone: string,
): string {
  const formatter = new Intl.DateTimeFormat(language, {
    ...LONG_DATE_OPTIONS,
    timeZone,
  });
  return formatter.format(instant).toLocaleUpperCase(language);
}

/**
 * Builds a one-decimal display value for a binary size unit.
 *
 * @remarks
 * The numeric value keeps full precision until locale formatting applies the
 * requested decimal limit.
 *
 * @param bytes - Nonnegative byte count.
 *
 * @param unitBytes - Number of bytes represented by the chosen unit.
 *
 * @param labelKey - Localized unit label key.
 *
 * @returns A display shape with one decimal place for the selected unit.
 *
 */
function createBinaryUnitDisplay(
  bytes: number,
  unitBytes: number,
  labelKey: NexSignVaultTranslationKey,
): FileSizeDisplay {
  return {
    fractionDigits: 1,
    labelKey,
    value: bytes / unitBytes,
  };
}

/**
 * Determines whether a binary unit value rounds up to the next unit boundary.
 *
 * @remarks
 * Promotion compares the rounded lower-unit value with the binary unit step.
 *
 * @param value - Value expressed in the lower binary unit.
 *
 * @returns Whether one decimal place rounds the value to the next unit.
 *
 */
function isPromotedToNextUnit(value: number): boolean {
  const roundedValue =
    Math.round(value * DECIMAL_ROUNDING_FACTOR) / DECIMAL_ROUNDING_FACTOR;
  return roundedValue >= KIBIBYTE;
}

/**
 * Selects the display unit and numeric value for a byte count.
 *
 * @remarks
 * Values that round up to the next binary unit at one decimal place are
 * promoted so they never display as exactly one thousand twenty-four lower
 * units.
 *
 * @param bytes - Nonnegative byte count.
 *
 * @returns Unit label key, numeric value, and decimal precision.
 *
 */
function createFileSizeDisplay(bytes: number): FileSizeDisplay {
  const isGigabyteRange = bytes >= GIBIBYTE;
  if (isGigabyteRange) {
    return createBinaryUnitDisplay(
      bytes,
      GIBIBYTE,
      FILE_SIZE_LABEL_KEYS.gibibyte,
    );
  }
  const isMegabyteRange = bytes >= MEBIBYTE;
  if (isMegabyteRange) {
    const megabytes = bytes / MEBIBYTE;
    const isGigabytePromoted = isPromotedToNextUnit(megabytes);
    if (isGigabytePromoted) {
      return createBinaryUnitDisplay(
        bytes,
        GIBIBYTE,
        FILE_SIZE_LABEL_KEYS.gibibyte,
      );
    }
    return createBinaryUnitDisplay(
      bytes,
      MEBIBYTE,
      FILE_SIZE_LABEL_KEYS.mebibyte,
    );
  }
  const isKilobyteRange = bytes >= KIBIBYTE;
  if (isKilobyteRange) {
    const kilobytes = bytes / KIBIBYTE;
    const isMegabytePromoted = isPromotedToNextUnit(kilobytes);
    if (isMegabytePromoted) {
      return createBinaryUnitDisplay(
        bytes,
        MEBIBYTE,
        FILE_SIZE_LABEL_KEYS.mebibyte,
      );
    }
    return createBinaryUnitDisplay(
      bytes,
      KIBIBYTE,
      FILE_SIZE_LABEL_KEYS.kibibyte,
    );
  }
  return {
    fractionDigits: 0,
    labelKey: FILE_SIZE_LABEL_KEYS.byte,
    value: bytes,
  };
}

/**
 * Formats a byte count as a human-readable, locale-aware binary file size.
 *
 * @remarks
 * The original byte count remains unchanged on API records; only display text
 * is formatted.
 *
 * @param bytes - Byte count from validated document metadata.
 *
 * @param language - Active NexSignVault locale.
 *
 * @param t - Translator for localized unit labels.
 *
 * @returns A formatted size such as 5 B, 1.5 KiB, or 10 MiB.
 *
 */
export function formatFileSize(
  bytes: number,
  language: NexSignVaultLanguage,
  t: NexSignVaultTranslate,
): string {
  const safeBytes = Math.max(0, bytes);
  const display = createFileSizeDisplay(safeBytes);
  const formattedValue = formatNumber(display.value, language, {
    maximumFractionDigits: display.fractionDigits,
  });
  const unitLabel = t(display.labelKey);
  return `${formattedValue} ${unitLabel}`;
}

/**
 * Converts a MIME type into a localized, user-facing file-type label.
 *
 * @remarks
 * Unknown MIME types fall back to a localized generic label instead of
 * exposing raw technical values.
 *
 * @param contentType - Validated MIME type from document metadata.
 *
 * @param t - Translator for localized file-type labels.
 *
 * @returns A localized label such as PDF or File.
 *
 */
export function formatFileTypeLabel(
  contentType: string,
  t: NexSignVaultTranslate,
): string {
  const normalizedType = contentType.trim().toLowerCase();
  const knownLabelKey = FILE_TYPE_KEYS[normalizedType];
  const hasKnownLabel = knownLabelKey !== undefined;
  const labelKey = hasKnownLabel ? knownLabelKey : GENERIC_FILE_TYPE_KEY;
  return t(labelKey);
}
