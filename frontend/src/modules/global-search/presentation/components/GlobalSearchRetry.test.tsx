import { Button } from "@nex-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import {
  GlobalSearchQueryError,
  type GlobalSearchPort,
} from "@/modules/global-search/application/index.js";
import { GlobalSearch } from "@/modules/global-search/presentation/components/GlobalSearch.js";
import { frontendErrorCodes } from "@/shared/errors/client-error-codes.js";

afterEach(cleanup);

it("keeps the search error visible and returns focus to the input during retry", async () => {
  const search = vi
    .fn<GlobalSearchPort["search"]>()
    .mockRejectedValueOnce(
      new GlobalSearchQueryError({
        errorCode: frontendErrorCodes.networkError,
        fieldErrors: [],
      }),
    )
    .mockReturnValue(new Promise(vi.fn()));
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  render(
    <QueryClientProvider client={client}>
      <GlobalSearch
        keyboardShortcutsEnabled
        onNavigatePage={vi.fn()}
        onOpenEnvelope={vi.fn()}
        pages={[]}
        renderTrigger={(props) => <Button {...props}>Open search</Button>}
        search={search}
        workspaceId="workspace-a"
      />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Open search" }));
  const input = await screen.findByRole("combobox");
  fireEvent.change(input, { target: { value: "services" } });
  const retryButton = await screen.findByRole("button", {
    name: "Tentar novamente",
  });
  fireEvent.click(retryButton);
  await waitFor(() => {
    expect(retryButton).toBeDisabled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("status", {
        name: "Buscando envelopes do espaço de trabalho…",
      }),
    ).toBeInTheDocument();
    expect(input).toHaveFocus();
  });
});
