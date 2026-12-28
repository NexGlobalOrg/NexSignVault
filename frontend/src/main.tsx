import { MotionProvider, ThemeProvider } from "@nex-ui/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createElement, StrictMode } from "react";
import reactDom from "react-dom/client";

import app from "@/App";
import { ApplicationStartup } from "@/app/components/ApplicationStartup.js";
import { appDependencies } from "@/app/composition/app-dependencies.js";
import { createApplicationInitialization } from "@/app/initialization/application-initialization.js";
import { createApplicationQueryClient } from "@/app/query/application-query-client.js";
import { nexSignVaultTheme } from "@/theme/nexsignvault-theme.js";

import type { Root } from "react-dom/client";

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
 * Renders the provider tree and observable startup container.
 *
 * @remarks
 * Composition creates the query client and initialization coordinator once,
 * then mounts the observable startup container inside the required providers.
 *
 * @param reactRoot - React root that owns the application.
 *
 * @returns Nothing; schedules the initial render and starts observation.
 *
 */
function renderApplicationRoot(reactRoot: Root): void {
  const queryClient = createApplicationQueryClient();
  const coordinator = createApplicationInitialization({
    getCurrentSession: appDependencies.getCurrentSession,
    queryClient,
  });
  reactRoot.render(
    createElement(
      StrictMode,
      null,
      createElement(
        ThemeProvider,
        { defaultMode: "system", theme: nexSignVaultTheme },
        createElement(
          MotionProvider,
          null,
          createElement(
            QueryClientProvider,
            { client: queryClient },
            createElement(ApplicationStartup, {
              coordinator,
              renderApplication: () => createElement(app),
            }),
          ),
        ),
      ),
    ),
  );
}

/**
 * Starts the application root and connects it to the real initialization plan.
 *
 * @remarks
 * The root element lookup runs before rendering so a missing mount point
 * fails the bootstrap explicitly.
 *
 * @returns Nothing; creates the React root and schedules the initial render.
 *
 */
function bootstrap(): void {
  const reactRoot = reactDom.createRoot(getRootElement());
  renderApplicationRoot(reactRoot);
}

bootstrap();
