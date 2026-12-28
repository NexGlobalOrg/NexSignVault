import { expect, it } from "vitest";

import type { EnvelopeListItem } from "@nexsignvault/validation/envelopes";

import { mapEnvelopeListItem } from "@/modules/envelopes/presentation/mappers/envelope-view-model.js";

/**
 * Recipient address with no displayable local-part characters.
 *
 * @remarks
 * The mapper should preserve this value as the recipient fallback.
 *
 */
const EMAIL_WITH_EMPTY_LOCAL_PART = "@example.com";
/**
 * Explicit UTC timezone used by mapper date formatting assertions.
 *
 * @remarks The formatter must not depend on the machine-local timezone.
 *
 */
const UTC_TIME_ZONE = "UTC";

/**
 * Valid list item shared by the mapper cases.
 *
 * @remarks
 * Individual tests override only the value under examination.
 *
 */
const BASE_ITEM: EnvelopeListItem = {
  createdAt: "2026-12-23T12:00:00.000Z",
  id: "NX-2025-084",
  recipientEmail: "i.sahin@example.com",
  status: "awaiting_signature",
  title: "  User-authored title  ",
  updatedAt: "2026-12-24T00:00:00.000Z",
};

it("maps stable API statuses, locale-aware recipient initials, and display dates", () => {
  const portugueseView = mapEnvelopeListItem(BASE_ITEM, "pt-BR", UTC_TIME_ZONE);
  const englishView = mapEnvelopeListItem(BASE_ITEM, "en", UTC_TIME_ZONE);

  expect(portugueseView).toMatchObject({
    id: BASE_ITEM.id,
    title: BASE_ITEM.title,
    recipient: "i sahin",
    initials: "IS",
    status: "awaiting_signature",
  });
  expect(englishView.initials).toBe("IS");
  expect(portugueseView.updatedAt).toBe(
    new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: UTC_TIME_ZONE,
    }).format(new Date(BASE_ITEM.updatedAt)),
  );
});

it.each([
  ["cancelled", "cancelled"],
  ["completed", "completed"],
  ["draft", "draft"],
  ["expired", "expired"],
  ["expiring_soon", "expiring_soon"],
  ["in_review", "in_review"],
] satisfies readonly [EnvelopeListItem["status"], string][])(
  "maps API status %s without changing its stable value",
  (status, expectedStatus) => {
    expect(
      mapEnvelopeListItem({ ...BASE_ITEM, status }, "en", UTC_TIME_ZONE).status,
    ).toBe(expectedStatus);
  },
);

it("falls back to the original email when its local part has no display text", () => {
  const item = { ...BASE_ITEM, recipientEmail: EMAIL_WITH_EMPTY_LOCAL_PART };

  expect(mapEnvelopeListItem(item, "en", UTC_TIME_ZONE)).toMatchObject({
    recipient: EMAIL_WITH_EMPTY_LOCAL_PART,
    initials: "@",
  });
});

it("rejects unsupported API statuses instead of mislabelling them", () => {
  const item = {
    ...BASE_ITEM,
    status: "unsupported" as EnvelopeListItem["status"],
  };

  expect(() => mapEnvelopeListItem(item, "en", UTC_TIME_ZONE)).toThrow(
    "unsupported status",
  );
});
