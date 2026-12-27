import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { EnvelopeQueryStatus } from "@/modules/envelopes/presentation/components/EnvelopeQueryStatus.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

/**
 * Localized retry action used by the terminal-error and retrying states.
 *
 * @remarks
 * The accessible name remains stable while the request is in flight.
 *
 */
const retryButtonName = "Tentar novamente";

afterEach(cleanup);

it("leaves ordinary fetching feedback to the affected content", () => {
  const { rerender } = render(
    <EnvelopeQueryStatus
      errorCode={undefined}
      isFetching={false}
      isPaused={false}
      onRetry={vi.fn()}
    />,
  );

  expect(screen.queryByRole("status")).toBeNull();

  rerender(
    <EnvelopeQueryStatus
      errorCode={undefined}
      isFetching
      isPaused={false}
      onRetry={vi.fn()}
    />,
  );
  expect(screen.queryByRole("status")).toBeNull();
});

it("announces paused queries", () => {
  render(
    <EnvelopeQueryStatus
      errorCode={undefined}
      isFetching={false}
      isPaused
      onRetry={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("status", { name: "Aguardando conexão…" }),
  ).toBeTruthy();
});

it("offers an explicit retry after a terminal collection error", () => {
  const onRetry = vi.fn();

  render(
    <EnvelopeQueryStatus
      errorCode={frontendErrorCodes.networkError}
      isFetching={false}
      isPaused={false}
      onRetry={onRetry}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: retryButtonName }));

  expect(onRetry).toHaveBeenCalledOnce();
});

it("keeps a failed query visible and disables retry while refetching", () => {
  render(
    <EnvelopeQueryStatus
      errorCode={frontendErrorCodes.networkError}
      isFetching
      isPaused={false}
      onRetry={vi.fn()}
    />,
  );

  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: retryButtonName })).toBeDisabled();
});
