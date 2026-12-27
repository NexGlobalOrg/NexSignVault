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
    const envelopes = within(primaryNavigation).getByRole("link", {
      name: "navigation:sections.envelopes3",
    });

    expect(envelopes).toHaveAttribute("aria-current", "page");
    expect(envelopes).toHaveAttribute("href", "/envelopes");
    fireEvent.click(envelopes);
    expect(onNavigate).toHaveBeenCalledWith(AppSections.Envelopes);
  });

  it("omits a zero pending badge and exposes only implemented destinations", () => {
    render(
      <AppSidebarNavigation
        onNavigate={vi.fn()}
        pendingCount={0}
        section={AppSections.Overview}
      />,
    );

    expect(
      screen.getByRole("link", { name: "navigation:sections.envelopes" }),
    ).not.toHaveTextContent("0");

    expect(screen.getAllByRole("link")).toHaveLength(
      Object.values(AppSections).length,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

it("leaves modified clicks to the browser for opening another tab", () => {
  const onNavigate = vi.fn();
  render(
    <AppSidebarNavigation
      onNavigate={onNavigate}
      pendingCount={0}
      section={AppSections.Overview}
    />,
  );
  const link = screen.getByRole("link", {
    name: "navigation:sections.documents",
  });
  const click = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    ctrlKey: true,
  });
  document.addEventListener(
    "click",
    (event) => {
      event.preventDefault();
    },
    { once: true },
  );
  fireEvent(link, click);
  expect(onNavigate).not.toHaveBeenCalled();
  expect(link).toHaveAttribute("href", "/documents");
});
