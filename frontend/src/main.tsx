import { applyInitialTheme, ThemeProvider } from "@nex-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, StrictMode } from "react";
import reactDom from "react-dom/client";

import app from "@/App";
import { StartupSkeleton } from "@/app/components/StartupSkeleton.js";
import { apiModes } from "@/config/app-config-schema.js";
import { getAppConfig } from "@/config/app-config.js";
import { i18nReady, startupMessages } from "@/i18n.js";
import { nexSignVaultTheme } from "@/theme/nexsignvault-theme.js";

import type { Root } from "react-dom/client";

import "@/styles.css";

/**
 * Configures the application-wide cache for API server state.
 *
 * @remarks
 * Failed requests are retried once; successful results remain fresh briefly.
 *
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

applyInitialTheme({ defaultMode: "system", theme: nexSignVaultTheme });

/**
 * Locates the DOM element used to mount the application.
 *
 * @remarks
 * Startup requires an element with the root identifier.
 *
 * @returns The application root element.
 *
 * @throws {Error} If the root element is absent.
 *
 */
function getRootElement(): HTMLElement {
  const rootElement = document.getElementById("root");
  const isRootElementMissing = rootElement === null;

  if (isRootElementMissing) {
    throw new Error("The application root element is missing.");
  }

  return rootElement;
}

/**
 * Completes initialization and mounts the React application.
 *
 * @remarks
 * The independent mock backend starts only in development or demo builds.
 * Initialization, worker, and mounting errors can reject.
 *
 * @param reactRoot - Existing root showing the startup status.
 *
 * @returns A promise that resolves after rendering is requested.
 *
 */
async function initializeApplication(reactRoot: Root): Promise<void> {
  await i18nReady;
  const config = getAppConfig();
  const isMockApiMode = config.apiMode === apiModes.mock;
  const canStartMockBackend =
    import.meta.env.DEV || import.meta.env.MODE === "demo";
  const shouldStartMockBackend = isMockApiMode && canStartMockBackend;

  if (shouldStartMockBackend) {
    const { startMockBackend } =
      await import("@nexsignvault/mock-backend/browser");
    await startMockBackend(config.mockLatency);
  }

  reactRoot.render(
    createElement(
      StrictMode,
      null,
      createElement(
        ThemeProvider,
        { defaultMode: "system", theme: nexSignVaultTheme },
        createElement(
          QueryClientProvider,
          { client: queryClient },
          createElement(app),
        ),
      ),
    ),
  );
}

/**
 * Displays localized startup feedback and initializes the application.
 *
 * @remarks
 * A failed initialization unmounts the loading view before error reporting.
 *
 * @returns A promise that resolves after rendering is requested.
 *
 */
async function bootstrap(): Promise<void> {
  const reactRoot = reactDom.createRoot(getRootElement());
  reactRoot.render(
    createElement(StartupSkeleton, {
      label: startupMessages.starting,
    }),
  );
  await initializeApplication(reactRoot).catch((error: unknown) => {
    reactRoot.unmount();
    throw error;
  });
}

/**
 * Reports a startup failure and replaces the root contents with an error.
 *
 * @remarks
 * Writes to the console and DOM; locating the root can itself throw.
 *
 * @param error - Failure caught from application startup.
 *
 * @returns No value; the failure is logged and announced in the root element.
 *
 */
function showStartupError(error: unknown): void {
  console.error("NexSignVault failed to start.", error);
  const rootElement = getRootElement();
  rootElement.textContent = startupMessages.startupError;
  rootElement.setAttribute("role", "alert");
}

void bootstrap().catch(showStartupError);
