import { MotionProvider, ThemeProvider } from "@nex-ui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { StartupExperience } from "@/app/components/StartupExperience.js";
import { startupMessages } from "@/i18n.js";

import type { ReactElement } from "react";

/**
 * Renders StartupExperience inside required theme and motion providers.
 *
 * @remarks
 * The providers supply the theme and reduced-motion context needed by the
 * splash surface without persisting theme state between tests.
 *
 * @param element - Startup experience element to render.
 *
 * @returns Testing Library render result.
 *
 */
function renderStartup(element: ReactElement) {
  return render(
    <ThemeProvider storage={null}>
      <MotionProvider mode="reduced">{element}</MotionProvider>
    </ThemeProvider>,
  );
}

afterEach(cleanup);

it("renders localized stage messages and measured progress at zero and updates", () => {
  const { container, rerender } = renderStartup(
    <StartupExperience
      failed={false}
      onRetry={vi.fn()}
      progress={0}
      ready={false}
      stage="translations"
    />,
  );

  expect(container.querySelector("img")).toHaveAttribute(
    "src",
    "/branding/nexsignvault-icon-light.svg",
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    startupMessages.stages.translations,
  );
  expect(
    screen.getByRole("progressbar", {
      name: startupMessages.stages.translations,
    }),
  ).toHaveAttribute("value", "0");

  rerender(
    <ThemeProvider storage={null}>
      <MotionProvider mode="reduced">
        <StartupExperience
          failed={false}
          onRetry={vi.fn()}
          progress={50}
          ready={false}
          stage="session"
        />
      </MotionProvider>
    </ThemeProvider>,
  );

  expect(screen.getByRole("status")).toHaveTextContent(
    startupMessages.stages.session,
  );
  expect(
    screen.getByRole("progressbar", {
      name: startupMessages.stages.session,
    }),
  ).toHaveAttribute("value", "50");
});

it("uses indeterminate progress and the general message when no measurement exists", () => {
  renderStartup(
    <StartupExperience failed={false} onRetry={vi.fn()} ready={false} />,
  );

  expect(screen.getByRole("status")).toHaveTextContent(
    startupMessages.starting,
  );
  expect(screen.getByRole("progressbar")).not.toHaveAttribute("value");
});

it("offers localized recovery without showing indeterminate progress", () => {
  const onRetry = vi.fn();
  renderStartup(<StartupExperience failed onRetry={onRetry} ready={false} />);

  expect(screen.getByRole("alert")).toHaveTextContent(
    startupMessages.startupError,
  );
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: startupMessages.retry }));
  expect(onRetry).toHaveBeenCalledOnce();
});
