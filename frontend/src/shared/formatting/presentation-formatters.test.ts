import { expect, it } from "vitest";

import type { NexSignVaultTranslate } from "@/i18n/use-nexsignvault-translation.js";
import {
  formatDateOnly,
  formatDateTime,
  formatFileSize,
  formatFileTypeLabel,
  formatLongDate,
  formatNumber,
} from "@/shared/formatting/presentation-formatters.js";

/**
 * Translation double that exposes the requested key for assertions.
 *
 * @remarks
 * The formatter behavior under test is independent of translated copy.
 *
 * @param key - Translation key requested by the formatter.
 *
 * @returns The requested key unchanged.
 *
 */
const translate = ((key: string) => key) as NexSignVaultTranslate;

/**
 * Active locale used by formatting assertions.
 *
 * @remarks
 * English keeps expected numeric and date expectations stable.
 *
 */
const ENGLISH_LOCALE = "en" as const;
/**
 * Timezone used by UTC presentation assertions.
 *
 * @remarks Explicit UTC keeps expected formatted output deterministic.
 *
 */
const UTC_TIME_ZONE = "UTC";
/**
 * Byte count in one kibibyte used by size tests.
 *
 * @remarks
 * Shared by unit-boundary promotion assertions.
 *
 */
const KIBIBYTE = 1024;
/**
 * Byte count in one mebibyte used by size tests.
 *
 * @remarks
 * Shared by promotion and unit-selection assertions.
 *
 */
const MEBIBYTE = KIBIBYTE * KIBIBYTE;
/**
 * Byte count in one gibibyte used by size tests.
 *
 * @remarks
 * Shared by the largest-unit assertions.
 *
 */
const GIBIBYTE = MEBIBYTE * KIBIBYTE;
/**
 * Positive integer multiplier used by size fixtures.
 *
 * @remarks
 * Shared by the promotion boundary assertions.
 *
 */
const ONE = 1;
/**
 * Fractional byte multiplier used by size fixtures.
 *
 * @remarks
 * Shared by the promotion boundary assertions.
 *
 */
const HALF = 0.5;
/**
 * Multiplier for the largest unit assertion.
 *
 * @remarks
 * Two gibibytes remain in the gibibyte unit.
 *
 */
const TWO = 2;
/**
 * Byte count expected to promote from bytes to kibibytes.
 *
 * @remarks
 * One and a half kibibytes formats with one decimal place.
 *
 */
const ONE_AND_HALF_KIBIBYTES = KIBIBYTE * (ONE + HALF);
/**
 * Negative byte input used to verify clamping.
 *
 * @remarks
 * Display sizes cannot be negative.
 *
 */
const NEGATIVE_BYTES = -10;
/**
 * Multi-gibibyte count used to verify largest unit selection.
 *
 * @remarks
 * Values above one gibibyte remain in the gibibyte unit.
 *
 */
const TWO_GIBIBYTES = GIBIBYTE * TWO;
/**
 * Expected byte label key.
 *
 * @remarks
 * The translator returns translation keys unchanged in this test.
 *
 */
const BYTE_LABEL = "common:fileSize.byte";
/**
 * Expected kibibyte label key.
 *
 * @remarks
 * Used after the kilobyte-range assertion.
 *
 */
const KIBIBYTE_LABEL = "common:fileSize.kibibyte";
/**
 * Expected mebibyte label key.
 *
 * @remarks
 * Used for promotion and unit-range assertions.
 *
 */
const MEBIBYTE_LABEL = "common:fileSize.mebibyte";
/**
 * Expected gibibyte label key.
 *
 * @remarks
 * Used for promotion and largest-unit assertions.
 *
 */
const GIBIBYTE_LABEL = "common:fileSize.gibibyte";
/**
 * Expected PDF label key.
 *
 * @remarks
 * Known MIME values map to their localized label.
 *
 */
const PDF_LABEL = "common:fileTypes.pdf";
/**
 * Expected generic file label key.
 *
 * @remarks
 * Unknown MIME values avoid exposing technical values.
 *
 */
const GENERIC_LABEL = "common:fileTypes.file";
/**
 * Number formatted with locale grouping and decimal limits.
 *
 * @remarks
 * Verifies number formatting uses Intl grouping and rounding.
 *
 */
const FORMATTED_NUMBER = 1234.56;
/**
 * Maximum fraction digits used for number formatting.
 *
 * @remarks
 * One decimal place matches file-size formatting precision.
 *
 */
const FRACTION_DIGITS = 1;
/**
 * Year used by date formatting fixtures.
 *
 * @remarks
 * Fixed values keep date expectations deterministic.
 *
 */
const TEST_YEAR = 2026;
/**
 * Zero-based month index for December.
 *
 * @remarks
 * JavaScript Date months are zero-based.
 *
 */
const TEST_MONTH = 11;
/**
 * Day used by date formatting fixtures.
 *
 * @remarks
 * Shared by timestamp and long-date assertions.
 *
 */
const TEST_DAY = 26;
/**
 * ISO timestamp used by timestamp formatting assertions.
 *
 * @remarks
 * Local timezone conversion is applied by Intl in both expected and actual values.
 *
 */
const TEST_TIMESTAMP = "2026-12-26T12:00:00.000Z";

it("formats byte counts with binary units, clamping and rounding promotion", () => {
  expect(formatFileSize(0, ENGLISH_LOCALE, translate)).toBe(`0 ${BYTE_LABEL}`);
  expect(formatFileSize(NEGATIVE_BYTES, ENGLISH_LOCALE, translate)).toBe(
    `0 ${BYTE_LABEL}`,
  );
  expect(
    formatFileSize(ONE_AND_HALF_KIBIBYTES, ENGLISH_LOCALE, translate),
  ).toBe(`1.5 ${KIBIBYTE_LABEL}`);
  expect(formatFileSize(MEBIBYTE - 1, ENGLISH_LOCALE, translate)).toBe(
    `1 ${MEBIBYTE_LABEL}`,
  );
  expect(formatFileSize(GIBIBYTE - 1, ENGLISH_LOCALE, translate)).toBe(
    `1 ${GIBIBYTE_LABEL}`,
  );
  expect(formatFileSize(TWO_GIBIBYTES, ENGLISH_LOCALE, translate)).toBe(
    `2 ${GIBIBYTE_LABEL}`,
  );
});

it("normalizes known MIME types and falls back for unknown values", () => {
  expect(formatFileTypeLabel(" Application/PDF ", translate)).toBe(PDF_LABEL);
  expect(formatFileTypeLabel("image/png", translate)).toBe(GENERIC_LABEL);
});

it("formats numeric, date and long-date values for the active locale", () => {
  expect(
    formatNumber(FORMATTED_NUMBER, ENGLISH_LOCALE, {
      maximumFractionDigits: FRACTION_DIGITS,
    }),
  ).toBe("1,234.6");
  expect(formatDateTime(TEST_TIMESTAMP, ENGLISH_LOCALE, UTC_TIME_ZONE)).toBe(
    new Intl.DateTimeFormat(ENGLISH_LOCALE, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: UTC_TIME_ZONE,
    }).format(new Date(TEST_TIMESTAMP)),
  );
  const testDate = new Date(TEST_YEAR, TEST_MONTH, TEST_DAY);
  expect(formatLongDate(testDate, ENGLISH_LOCALE, UTC_TIME_ZONE)).toBe(
    new Intl.DateTimeFormat(ENGLISH_LOCALE, {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: UTC_TIME_ZONE,
    })
      .format(testDate)
      .toLocaleUpperCase(ENGLISH_LOCALE),
  );
});

it("formats one unchanged UTC instant in each requested timezone", () => {
  const timestamp = "2026-12-26T18:00:00Z";
  const originalTimestamp = timestamp;
  const presentationZones = [
    "America/Sao_Paulo",
    "America/New_York",
    "Asia/Tokyo",
  ] as const;
  const formatted = presentationZones.map((timeZone) =>
    formatDateTime(timestamp, ENGLISH_LOCALE, timeZone),
  );
  expect(formatted).toEqual([
    "Dec 26, 2026, 3:00 PM",
    "Dec 26, 2026, 1:00 PM",
    "Dec 27, 2026, 3:00 AM",
  ]);
  expect(timestamp).toBe(originalTimestamp);
});

it("keeps date-only calendar values unchanged by timezone formatting", () => {
  expect(formatDateOnly("2026-12-26", ENGLISH_LOCALE)).toBe(
    "December 26, 2026",
  );
  expect(formatDateOnly("2027-01-01", "pt-BR")).toBe("1 de janeiro de 2027");
});
