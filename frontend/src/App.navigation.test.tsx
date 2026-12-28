import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, expect, it, vi } from "vitest";

import app from "@/App.js";

vi.mock("@/app/hooks/use-app-state.js", () => ({
  useAppState: () => ({ envelopes: [], isNotFound: true, language: "en" }),
}));

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(cleanup);

it("renders an unavailable path instead of the application shell", () => {
  render(createElement(app));

  expect(screen.getByText("common:app.notFoundTitle")).toBeVisible();
  expect(
    screen.getByRole("link", { name: "common:app.goToDashboard" }),
  ).toHaveAttribute("href", "/");
  expect(screen.queryByRole("navigation")).toBeNull();
});
