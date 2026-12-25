import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppSidebarNavigation } from "@/app/components/AppSidebarNavigation.js";
import { AppSections } from "@/app/navigation.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    t: (key: string) => key,
  }),
}));

afterEach(cleanup);

describe("AppSidebarNavigation", () => {
  it("marks the current page and shows pending count only for envelopes", () => {
    const onNavigate = vi.fn();

    render(
      <AppSidebarNavigation
        onNavigate={onNavigate}
        pendingCount={3}
        section={AppSections.Envelopes}
      />,
    );

    const primaryNavigation = screen.getByRole("navigation", {
      name: "navigation:primaryNav",
    });
    const envelopes = within(primaryNavigation).getByRole("button", {
      name: "navigation:sections.envelopes3",
    });

    expect(envelopes).toHaveAttribute("aria-current", "page");
    fireEvent.click(envelopes);
    expect(onNavigate).toHaveBeenCalledWith(AppSections.Envelopes);
  });

  it("omits a zero pending badge and disables unavailable actions", () => {
    render(
      <AppSidebarNavigation
        onNavigate={vi.fn()}
        pendingCount={0}
        section={AppSections.Overview}
      />,
    );

    expect(
      screen.getByRole("button", { name: "navigation:sections.envelopes" }),
    ).not.toHaveTextContent("0");

    expect(
      screen.getByRole("button", { name: /navigation:bulkSend/ }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /navigation:settings/ }),
    ).toBeDisabled();
  });
});
