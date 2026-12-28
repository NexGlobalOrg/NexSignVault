import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import {
  StatusBadge,
  statusTranslationKeys,
} from "@/modules/envelopes/presentation/components/StatusBadge.js";
import {
  EnvelopeDisplayStatuses,
  type EnvelopeDisplayStatus,
} from "@/modules/envelopes/presentation/models/envelope.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(cleanup);

it.each([
  EnvelopeDisplayStatuses.AwaitingSignature,
  EnvelopeDisplayStatuses.InReview,
  EnvelopeDisplayStatuses.Completed,
  EnvelopeDisplayStatuses.Draft,
  EnvelopeDisplayStatuses.ExpiringSoon,
] satisfies readonly EnvelopeDisplayStatus[])(
  "presents %s with its matching localized label",
  (status) => {
    render(<StatusBadge status={status} />);

    const translationKey = `envelopes:envelope.status.${status}`;
    expect(statusTranslationKeys[status]).toBe(translationKey);
    expect(screen.getByText(translationKey)).toBeTruthy();
  },
);
