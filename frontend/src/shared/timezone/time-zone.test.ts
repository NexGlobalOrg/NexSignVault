import { afterEach, expect, it, vi } from "vitest";

import {
  createTimeZoneOptions,
  searchTimeZoneOptions,
} from "@/shared/timezone/time-zone-options.js";
import {
  detectBrowserTimeZone,
  formatUtcOffset,
  getHourInTimeZone,
  getTimeZoneOffsetMinutes,
  resolveEffectiveTimeZone,
} from "@/shared/timezone/time-zone.js";

/**
 * Absolute instant used to exercise date-specific timezone offsets.
 *
 * @remarks It is in winter for the Northern hemisphere and summer for the Southern hemisphere.
 *
 */
const DECEMBER_INSTANT = new Date("2026-12-26T18:00:00Z");

/**
 * Sao Paulo zone used to verify Automatic mode in the browser fixture.
 *
 * @remarks This is intentionally distinct from the fallback timezone.
 *
 */
const SAO_PAULO_ZONE = "America/Sao_Paulo";
/**
 * Historical canonical spelling of Nepal's IANA timezone.
 *
 * @remarks Intl canonicalizes this spelling to `Asia/Katmandu`.
 *
 */
const NEPAL_ZONE = "Asia/Katmandu";
/**
 * New York zone used to check northern-hemisphere seasonal offsets.
 *
 * @remarks December is standard time in this zone.
 *
 */
const NEW_YORK_ZONE = "America/New_York";
/**
 * Malformed zone identifier used to verify validation failures.
 *
 * @remarks
 * It cannot resolve through Intl and must fall back or reject.
 *
 */
const INVALID_ZONE = "Invalid/Zone";
/**
 * India zone used to exercise a half-hour UTC offset.
 *
 * @remarks The expected offset is 330 minutes east of UTC.
 *
 */
const KOLKATA_ZONE = "Asia/Kolkata";
/**
 * Current offset in minutes for India in the December fixture.
 *
 * @remarks This is a half-hour offset, not a whole-hour offset.
 *
 */
const KOLKATA_OFFSET_MINUTES = 330;
/**
 * Current offset in minutes for Nepal in the December fixture.
 *
 * @remarks This is a quarter-hour-plus offset.
 *
 */
const NEPAL_OFFSET_MINUTES = 345;
/**
 * Current offset in minutes for New York in the December fixture.
 *
 * @remarks This is standard time, five hours west of UTC.
 *
 */
const NEW_YORK_OFFSET_MINUTES = -300;
/**
 * UTC label displayed for the New York offset.
 *
 * @remarks Presentation adds the sign and zero-padded fields.
 *
 */
const NEW_YORK_OFFSET_LABEL = "UTC-05:00";
/**
 * UTC label displayed for the Nepal offset.
 *
 * @remarks Presentation adds the sign and zero-padded fields.
 *
 */
const NEPAL_OFFSET_LABEL = "UTC+05:45";
/**
 * Localized labels used by option-search fixtures.
 *
 * @remarks The labels are fixed values so catalog tests remain deterministic.
 *
 */
const SEARCH_LABELS = {
  automatic: "Automatic",
  timeZone: "Timezone",
} as const;
/**
 * Search terms exercising supported, prefixed, compact, and malformed offsets.
 *
 * @remarks Each term must be handled without throwing or storing an offset as a zone.
 *
 */
const OFFSET_SEARCH_TERMS = [
  "UTC+05:45",
  "GMT+2",
  "-3",
  "+0545",
  "+05",
  "+05:4",
  "+05:45:30",
  "+12345",
  "+a5",
  "+14:30",
  "+15",
  "UTC",
  "America/Not_A_Zone",
  "+",
  "-",
  ":",
  "+:",
] as const;
/**
 * Search text capturing the Nepal offset by its numeric UTC offset.
 *
 * @remarks This demonstrates offset search without storing an offset identity.
 *
 */
const NEPAL_OFFSET_SEARCH = "+05:45";

it("uses browser Automatic mode and falls back to UTC for invalid detection", () => {
  expect(detectBrowserTimeZone().length).toBeGreaterThan(0);
  expect(
    resolveEffectiveTimeZone({ mode: "automatic" }, "invalid/zone").zone,
  ).toBe("UTC");
  expect(
    resolveEffectiveTimeZone({ mode: "automatic" }, SAO_PAULO_ZONE).zone,
  ).toBe(SAO_PAULO_ZONE);
});

it("retains Manual IANA zones and formats dynamic whole/fractional offsets", () => {
  expect(
    resolveEffectiveTimeZone(
      { mode: "manual", zone: NEPAL_ZONE },
      NEW_YORK_ZONE,
    ).zone,
  ).toBe(NEPAL_ZONE);
  expect(getTimeZoneOffsetMinutes(DECEMBER_INSTANT, KOLKATA_ZONE)).toBe(
    KOLKATA_OFFSET_MINUTES,
  );
  expect(getTimeZoneOffsetMinutes(DECEMBER_INSTANT, NEPAL_ZONE)).toBe(
    NEPAL_OFFSET_MINUTES,
  );
  expect(getTimeZoneOffsetMinutes(DECEMBER_INSTANT, NEW_YORK_ZONE)).toBe(
    NEW_YORK_OFFSET_MINUTES,
  );
  expect(getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toBe(0);
  expect(formatUtcOffset(NEW_YORK_OFFSET_MINUTES)).toBe(NEW_YORK_OFFSET_LABEL);
  expect(formatUtcOffset(NEPAL_OFFSET_MINUTES)).toBe(NEPAL_OFFSET_LABEL);
});

it("searches timezone options by city, IANA region and current UTC offset", () => {
  const options = createTimeZoneOptions({
    automaticLabel: SEARCH_LABELS.automatic,
    timeZoneLabel: SEARCH_LABELS.timeZone,
    instant: DECEMBER_INSTANT,
    detectedZone: SAO_PAULO_ZONE,
  });
  const kathmandu = searchTimeZoneOptions({
    options,
    search: NEPAL_ZONE,
    page: 1,
    pageSize: 10,
  });
  const nepalOffset = searchTimeZoneOptions({
    options,
    search: NEPAL_OFFSET_SEARCH,
    page: 1,
    pageSize: 20,
  });
  const automatic = searchTimeZoneOptions({
    options,
    search: SEARCH_LABELS.automatic,
    page: 1,
    pageSize: 10,
  });
  expect(kathmandu.options.map((option) => option.value)).toContain(NEPAL_ZONE);
  expect(nepalOffset.options.map((option) => option.value)).toContain(
    NEPAL_ZONE,
  );
  expect(automatic.options[0]?.value).toBe("automatic");
});

it("handles canonical aliases, compact offsets and malformed offset searches", () => {
  const options = createTimeZoneOptions({
    automaticLabel: SEARCH_LABELS.automatic,
    timeZoneLabel: SEARCH_LABELS.timeZone,
    instant: DECEMBER_INSTANT,
    detectedZone: SAO_PAULO_ZONE,
  });
  for (const search of OFFSET_SEARCH_TERMS) {
    expect(() =>
      searchTimeZoneOptions({ options, search, page: 1, pageSize: 10 }),
    ).not.toThrow();
  }
  const canonical = searchTimeZoneOptions({
    options,
    search: SAO_PAULO_ZONE,
    page: 1,
    pageSize: 10,
  });
  const compact = searchTimeZoneOptions({
    options,
    search: "+0545",
    page: 1,
    pageSize: 10,
  });
  const prefixed = searchTimeZoneOptions({
    options,
    search: "UTC+05:45",
    page: 1,
    pageSize: 10,
  });
  expect(canonical.options.map((option) => option.value)).toContain(
    SAO_PAULO_ZONE,
  );
  expect(compact.options.map((option) => option.value)).toContain(NEPAL_ZONE);
  expect(prefixed.options.map((option) => option.value)).toContain(NEPAL_ZONE);
});

/**
 * Mocks Intl.DateTimeFormat.formatToParts for offset/hour edge cases.
 *
 * @remarks
 * Spy restoration runs after each test in this file.
 *
 * @param parts - Format parts returned by the mocked formatter.
 *
 * @returns Spy used to restore after the test.
 *
 */
function mockFormatToParts(parts: readonly Intl.DateTimeFormatPart[]) {
  return vi
    .spyOn(Intl.DateTimeFormat.prototype, "formatToParts")
    .mockReturnValue([...parts]);
}

afterEach(() => {
  vi.restoreAllMocks();
});

it("falls back to UTC when browser timezone detection returns an invalid zone", () => {
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    locale: "en-US",
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: INVALID_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
    hour12: false,
    weekday: "short",
    era: "short",
    monthCycle: "month",
    timeZoneName: "short",
  } as Intl.ResolvedDateTimeFormatOptions);
  expect(detectBrowserTimeZone()).toBe("UTC");
});

it("rejects invalid instants and zones when reading offsets", () => {
  expect(() => getTimeZoneOffsetMinutes(new Date("invalid"), "UTC")).toThrow(
    RangeError,
  );
  expect(() =>
    getTimeZoneOffsetMinutes(DECEMBER_INSTANT, INVALID_ZONE),
  ).toThrow(RangeError);
});

it("handles zero, invalid, malformed, and out-of-range Intl offsets", () => {
  mockFormatToParts([{ type: "timeZoneName", value: "GMT" }]);
  expect(getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toBe(0);
  mockFormatToParts([{ type: "timeZoneName", value: "UTC" }]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
  mockFormatToParts([{ type: "timeZoneName", value: "GMT+05:99" }]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
  mockFormatToParts([{ type: "timeZoneName", value: "GMT+1:2:3" }]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
  mockFormatToParts([{ type: "timeZoneName", value: "GMT+ab" }]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
  mockFormatToParts([{ type: "timeZoneName", value: "GMT+" }]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
  mockFormatToParts([{ type: "timeZoneName", value: "GMTbad" }]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
  mockFormatToParts([]);
  expect(() => getTimeZoneOffsetMinutes(DECEMBER_INSTANT, "UTC")).toThrow(
    RangeError,
  );
});

it("rejects missing or out-of-range local hours from Intl", () => {
  mockFormatToParts([]);
  expect(() => getHourInTimeZone(DECEMBER_INSTANT, "UTC")).toThrow(RangeError);
  mockFormatToParts([{ type: "hour", value: "25" }]);
  expect(() => getHourInTimeZone(DECEMBER_INSTANT, "UTC")).toThrow(RangeError);
});
