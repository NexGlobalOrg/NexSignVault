import type { ThemeConfiguration } from "@nex-ui/react";

/**
 * NexSignVault brand and typography overrides applied to Nex UI semantic tokens.
 *
 * @remarks
 * Color token keys follow the public package's semantic naming convention.
 *
 */
export const nexSignVaultTheme: ThemeConfiguration = {
  colors: {
    primary: "#635bdb",
    ["primary-foreground"]: "#ffffff",
  },
  typography: {
    sans: '"Avenir Next", Avenir, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
};
