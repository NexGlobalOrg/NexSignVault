import en from "#startup/locales/en/common.json" with { type: "json" };
import ptBr from "#startup/locales/pt-BR/common.json" with { type: "json" };
import { nexSignVaultTheme } from "#startup/theme/nexsignvault-theme.ts";

import type { Plugin } from "vite";

/**
 * Supplies the static startup surface with canonical branding and messages.
 *
 * @remarks The inline payload remains usable before the application bundle.
 *
 * @param defaultLocale - Optional configured default language.
 *
 * @returns A plugin that inserts escaped startup configuration into HTML.
 *
 */
export function prebootstrapConfiguration(defaultLocale?: string): Plugin {
  const payload = {
    defaultLocale,
    messages: {
      en: {
        starting: en.app.starting,
        error: en.app.startupError,
        retry: en.actions.retry,
      },
      "pt-BR": {
        starting: ptBr.app.starting,
        error: ptBr.app.startupError,
        retry: ptBr.actions.retry,
      },
    },
    primary: nexSignVaultTheme.colors?.primary,
    primaryForeground: nexSignVaultTheme.colors?.["primary-foreground"],
    sans: nexSignVaultTheme.typography?.sans,
  };
  const serialized = JSON.stringify(payload).replaceAll("<", "\\u003c");
  return {
    name: "prebootstrap-configuration",
    transformIndexHtml(html) {
      return html.replace("__NEX_PREBOOTSTRAP_CONFIGURATION__", serialized);
    },
  };
}
