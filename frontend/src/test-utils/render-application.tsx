import { ThemeProvider } from "@nex-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createElement } from "react";

import app from "@/App.js";
import { nexSignVaultTheme } from "@/theme/nexsignvault-theme.js";

/**
 * Renders the app with an isolated React Query cache.
 *
 * @remarks
 * Disabling automatic retries leaves request behavior controlled by test ports.
 *
 * @returns The mounted app and Testing Library query helpers.
 *
 */
export function renderApplication() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: 0, retry: false } },
  });

  return render(
    <ThemeProvider defaultMode="system" theme={nexSignVaultTheme}>
      <QueryClientProvider client={queryClient}>
        {createElement(app)}
      </QueryClientProvider>
    </ThemeProvider>,
  );
}
