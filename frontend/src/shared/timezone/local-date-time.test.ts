import { expect, it } from "vitest";

import {
  getUtcRangeForLocalDate,
  resolveLocalDateTime,
} from "@/shared/timezone/local-date-time.js";

/**
 * New York timezone used for DST gap, overlap and day-boundary fixtures.
 *
 * @remarks The selected 2026 dates include one spring and one fall transition.
 *
 */
const NEW_YORK_TIME_ZONE = "America/New_York";
/**
 * Date-time fields in the spring-forward gap.
 *
 * @remarks This local hour is skipped by New York's 2026 daylight-saving change.
 *
 */
const SPRING_GAP = {
  year: 2026,
  month: 3,
  day: 8,
  hour: 2,
  minute: 30,
} as const;
/**
 * Local value in the fall-back repeated hour.
 *
 * @remarks This wall time maps to two distinct UTC instants.
 *
 */
const FALL_OVERLAP = {
  year: 2026,
  month: 11,
  day: 1,
  hour: 1,
  minute: 30,
} as const;
/**
 * ISO local date of the spring DST transition fixture.
 *
 * @remarks It is a calendar date, not a UTC instant.
 *
 */
const SPRING_DATE_ONLY = "2026-03-08";
/**
 * ISO local date of the fall DST transition fixture.
 *
 * @remarks It is a calendar date, not a UTC instant.
 *
 */
const FALL_DATE_ONLY = "2026-11-01";

it("reports nonexistent and ambiguous daylight-saving wall times explicitly", () => {
  expect(resolveLocalDateTime(SPRING_GAP, NEW_YORK_TIME_ZONE).kind).toBe(
    "nonexistent",
  );
  const repeated = resolveLocalDateTime(FALL_OVERLAP, NEW_YORK_TIME_ZONE);
  expect(repeated.kind).toBe("ambiguous");
  const hasAmbiguousResult = repeated.kind === "ambiguous";
  if (hasAmbiguousResult) {
    expect(repeated.candidates).toEqual([
      "2026-11-01T05:30:00.000Z",
      "2026-11-01T06:30:00.000Z",
    ]);
  }
});

it("calculates timezone-local date boundaries across short and long DST days", () => {
  const shortDay = getUtcRangeForLocalDate(
    SPRING_DATE_ONLY,
    NEW_YORK_TIME_ZONE,
  );
  const longDay = getUtcRangeForLocalDate(FALL_DATE_ONLY, NEW_YORK_TIME_ZONE);
  expect(shortDay).toEqual({
    start: "2026-03-08T05:00:00.000Z",
    end: "2026-03-09T04:00:00.000Z",
  });
  expect(longDay).toEqual({
    start: "2026-11-01T04:00:00.000Z",
    end: "2026-11-02T05:00:00.000Z",
  });
});

it("rejects invalid local dates and invalid IANA zones", () => {
  expect(getUtcRangeForLocalDate("2026-02-30", "UTC")).toBeNull();
  expect(
    resolveLocalDateTime(
      { year: 2026, month: 12, day: 26, hour: 12, minute: 0 },
      "UTC-05:00",
    ).kind,
  ).toBe("invalidTimeZone");
});

it("handles invalid direct local date-time input and invalid date ranges", () => {
  expect(
    resolveLocalDateTime(
      { year: 2026, month: 2, day: 30, hour: 12, minute: 0 },
      "UTC",
    ).kind,
  ).toBe("invalidDateTime");
  expect(getUtcRangeForLocalDate("2026-12-26", "UTC-05:00")).toBeNull();
});
