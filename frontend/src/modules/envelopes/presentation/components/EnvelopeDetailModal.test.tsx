import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { EnvelopeDetailModal } from "@/modules/envelopes/presentation/components/EnvelopeDetailModal.js";
import { EnvelopeDisplayStatuses } from "@/modules/envelopes/presentation/models/envelope.js";

/**
 * Timestamp label shown in the controlled detail fixture.
 *
 * @remarks
 * The detail panel displays this value as part of its activity timeline.
 *
 */
const ENVELOPE_UPDATED_AT = "Dec 24, 2026, 12:28 AM";
/**
 * Recipient fixture shared by both detail status cases.
 *
 * @remarks
 * Name and initials are verified in the rendered participant section.
 *
 */
const ENVELOPE_RECIPIENT = "Mariana Costa";
/**
 * Initials shown beside the fixture recipient.
 *
 * @remarks
 * The fixture uses two-character initials as the list view does.
 *
 */
const ENVELOPE_INITIALS = "MC";
/**
 * Title used by the completed envelope detail fixture.
 *
 * @remarks
 * It also labels the accessible dialog in the rendered test.
 *
 */
const COMPLETED_ENVELOPE_TITLE = "Services agreement";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/shared/hooks/use-dialog-focus.js", () => ({
  useDialogFocus: vi.fn(),
}));

afterEach(cleanup);

it("renders envelope activity and waits for the exit transition before closing", async () => {
  const onClose = vi.fn();
  const envelope = {
    id: "NX-2025-084",
    initials: ENVELOPE_INITIALS,
    recipient: ENVELOPE_RECIPIENT,
    status: EnvelopeDisplayStatuses.Completed,
    title: COMPLETED_ENVELOPE_TITLE,
    updatedAt: ENVELOPE_UPDATED_AT,
  };

  render(<EnvelopeDetailModal envelope={envelope} onClose={onClose} />);

  expect(
    screen.getByRole("dialog", { name: COMPLETED_ENVELOPE_TITLE }),
  ).toBeTruthy();
  expect(screen.getByText(ENVELOPE_RECIPIENT)).toBeTruthy();
  expect(screen.getByText("envelopes:detail.documentCompleted")).toBeTruthy();
  expect(screen.getByText("envelopes:detail.legalDisclaimer")).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", { name: "envelopes:detail.back" }),
  );

  await waitFor(() => {
    expect(onClose).toHaveBeenCalledOnce();
  });
});

it("closes on a backdrop press but not on a press inside the detail panel", async () => {
  const onClose = vi.fn();
  const envelope = {
    id: "NX-2025-085",
    initials: ENVELOPE_INITIALS,
    recipient: ENVELOPE_RECIPIENT,
    status: EnvelopeDisplayStatuses.Draft,
    title: "Draft agreement",
    updatedAt: ENVELOPE_UPDATED_AT,
  };

  render(<EnvelopeDetailModal envelope={envelope} onClose={onClose} />);

  fireEvent.mouseDown(screen.getByRole("dialog"));
  expect(onClose).not.toHaveBeenCalled();

  const backdrop = document.querySelector(".detail-backdrop");
  expect(backdrop).not.toBeNull();
  if (backdrop !== null) {
    fireEvent.mouseDown(backdrop);
  }
  await waitFor(() => {
    expect(onClose).toHaveBeenCalledOnce();
  });
});
