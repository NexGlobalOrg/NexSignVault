import { lazy } from "react";

/**
 * Lazily loads the workspace contacts page chunk.
 *
 * @remarks
 * Route-level code splitting keeps feature pages out of the initial shell
 * bundle while preserving the public presentation entry point.
 *
 * @returns The lazy contacts page component.
 *
 */
export const contactsPage = lazy(() =>
  import("@/modules/contacts/presentation/index.js").then((module) => ({
    default: module.ContactsPage,
  })),
);

/**
 * Lazily loads the workspace documents page chunk.
 *
 * @remarks
 * Document library code is loaded only when the resources route is selected.
 *
 * @returns The lazy documents page component.
 *
 */
export const documentsPage = lazy(() =>
  import("@/modules/documents/presentation/index.js").then((module) => ({
    default: module.DocumentsPage,
  })),
);

/**
 * Lazily loads the settings page chunk.
 *
 * @remarks
 * Settings compose only when the user opens the dedicated settings route.
 *
 * @returns The lazy settings page component.
 *
 */
export const settingsPage = lazy(() =>
  import("@/modules/settings/presentation/index.js").then((module) => ({
    default: module.SettingsPage,
  })),
);

/**
 * Lazily loads the workspace templates page chunk.
 *
 * @remarks
 * Template management stays out of the initial route shell chunk.
 *
 * @returns The lazy templates page component.
 *
 */
export const templatesPage = lazy(() =>
  import("@/modules/templates/presentation/index.js").then((module) => ({
    default: module.TemplatesPage,
  })),
);
