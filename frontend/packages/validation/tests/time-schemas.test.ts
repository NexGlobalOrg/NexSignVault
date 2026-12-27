import { describe, expect, it } from "vitest";

import {
  dateOnlySchema,
  isValidIanaTimeZone,
  serializeUtcTimestamp,
  utcTimestampSchema,
} from "@nexsignvault/validation/time";

/**
 * Canonical whole-second UTC instant fixture.
 *
 * @remarks The literal ends in Z and carries no numeric offset.
 *
 */
const VALID_UTC = "2026-12-26T18:00:00Z";
/**
 * Canonical UTC instant fixture with fractional milliseconds.
 *
 * @remarks The schema accepts both whole-second and fractional UTC values.
 *
 */
const FRACTIONAL_VALID_UTC = "2026-12-26T18:00:00.123Z";
/**
 * Canonical UTC instant used for Date serialization assertions.
 *
 * @remarks The Date and string representations must match exactly.
 *
 */
const INSTANT_WITH_MILLISECONDS = "2026-12-26T18:00:00.000Z";
/**
 * Timestamp containing a numeric offset instead of Z.
 *
 * @remarks This wire value is deliberately rejected.
 *
 */
const OFFSET_TIMESTAMP = "2026-12-26T18:00:00-03:00";
/**
 * Timezone-less timestamp fixture.
 *
 * @remarks Absence of a UTC designator must fail validation.
 *
 */
const LOCAL_TIMESTAMP = "2026-12-26T18:00:00";
/**
 * Impossible calendar timestamp fixture.
 *
 * @remarks February 30 is rejected despite the matching pattern.
 *
 */
const INVALID_CALENDAR_TIMESTAMP = "2026-02-30T12:00:00Z";
/**
 * Invalid Date used to prove serializer failure behavior.
 *
 * @remarks A non-finite instant must throw rather than emit invalid text.
 *
 */
const INVALID_INSTANT = new Date(Number.NaN);
/**
 * Valid ISO calendar date fixture.
 *
 * @remarks Date-only values remain unshifted calendar strings.
 *
 */
const VALID_DATE_ONLY = "2026-12-26";
/**
 * Impossible leap-day calendar fixture.
 *
 * @remarks 2026 is not a leap year.
 *
 */
const INVALID_LEAP_DATE = "2026-02-29";
/**
 * Impossible month calendar fixture.
 *
 * @remarks Month values above twelve are rejected.
 *
 */
const INVALID_MONTH_DATE = "2026-13-01";

describe("absolute timestamp contract", () => {
  it("accepts canonical UTC instants with the Z designator", () => {
    expect(utcTimestampSchema.parse(VALID_UTC)).toBe(VALID_UTC);
    expect(utcTimestampSchema.parse(FRACTIONAL_VALID_UTC)).toBe(
      FRACTIONAL_VALID_UTC,
    );
  });

  it("rejects numeric offsets, timezone-less values and invalid dates", () => {
    expect(utcTimestampSchema.safeParse(OFFSET_TIMESTAMP).success).toBe(false);
    expect(utcTimestampSchema.safeParse(LOCAL_TIMESTAMP).success).toBe(false);
    expect(
      utcTimestampSchema.safeParse(INVALID_CALENDAR_TIMESTAMP).success,
    ).toBe(false);
  });

  it("serializes absolute instants to UTC Z without modifying the Date", () => {
    const instant = new Date(INSTANT_WITH_MILLISECONDS);
    const original = instant.getTime();
    expect(serializeUtcTimestamp(instant)).toBe(INSTANT_WITH_MILLISECONDS);
    expect(instant.getTime()).toBe(original);
    expect(() => serializeUtcTimestamp(INVALID_INSTANT)).toThrow(RangeError);
  });
});

describe("date-only and timezone validation", () => {
  it("accepts real calendar dates and rejects malformed or impossible dates", () => {
    expect(dateOnlySchema.parse(VALID_DATE_ONLY)).toBe(VALID_DATE_ONLY);
    expect(dateOnlySchema.safeParse(INVALID_LEAP_DATE).success).toBe(false);
    expect(dateOnlySchema.safeParse(INVALID_MONTH_DATE).success).toBe(false);
  });

  it("accepts named IANA zones and rejects invalid zones and numeric offsets", () => {
    expect(isValidIanaTimeZone("America/Sao_Paulo")).toBe(true);
    expect(isValidIanaTimeZone("UTC")).toBe(true);
    expect(isValidIanaTimeZone("America/Not_A_Zone")).toBe(false);
    expect(isValidIanaTimeZone("-03:00")).toBe(false);
    expect(isValidIanaTimeZone("UTC-03:00")).toBe(false);
  });
});
