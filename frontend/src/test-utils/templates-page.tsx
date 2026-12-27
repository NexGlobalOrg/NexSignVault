import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePort } from "@/modules/templates/application/index.js";
import { TemplatesPage } from "@/modules/templates/presentation/index.js";

import type { UserEvent } from "@testing-library/user-event";

/**
 * ISO timestamp shared by both persisted template time fields.
 *
 * @remarks It keeps the fixture deterministic and avoids date boundary cases.
 *
 */
const RESOURCE_TIMESTAMP = "2026-01-01T10:00:00.000Z";
/**
 * Stable template displayed by the collection page.
 *
 * @remarks Mutation responses use this complete API resource.
 *
 */
export const TEMPLATE: Template = {
  id: "015d87c4-c9bc-48e7-bb5b-1e1dc257b99c",
  name: "Agreement",
  description: "Reusable service agreement",
  status: "draft",
  createdAt: RESOURCE_TIMESTAMP,
  updatedAt: RESOURCE_TIMESTAMP,
};

/**
 * Accessible labels used by the template interaction scenarios.
 *
 * @remarks Stable translation keys keep assertions locale-independent.
 *
 */
export const TEMPLATE_LABELS = {
  name: "secondary:templates.name",
  description: "secondary:templates.descriptionLabel",
  create: "secondary:templates.create",
  cancel: "secondary:templates.cancel",
  primaryAction: "secondary:templates.primaryAction",
  createDialogTitle: "secondary:templates.createDialogTitle",
  createDialogDescription: "secondary:templates.createDialogDescription",
  search: "secondary:templates.search",
  edit: "secondary:templates.edit",
  save: "secondary:templates.save",
  duplicate: "secondary:templates.duplicate",
  archive: "secondary:templates.archive",
  publish: "secondary:templates.publish",
  use: "secondary:templates.use",
  published: "secondary:templates.statusPublished",
  loading: "secondary:templates.loading",
  empty: "secondary:templates.empty",
  error: "secondary:templates.error",
} as const;
/**
 * Accessible label used by the contextual template action trigger.
 *
 * @remarks
 * The translation mock returns the translation key itself.
 *
 */
export const TEMPLATE_ACTIONS_TRIGGER = "secondary:templates.actionsAccessible";
/**
 * Count of collection reads after a successful creation mutation.
 *
 * @remarks Creation follows the initial list request with one refresh.
 *
 */
export const REFRESHED_LIST_CALLS = 2;
/**
 * Replacement name entered in the shared template editor.
 *
 * @remarks The port receives this exact user-selected value.
 *
 */
export const UPDATED_TEMPLATE_NAME = "Updated agreement";
/**
 * Description used by the template creation form.
 *
 * @remarks The test verifies form text reaches the application port.
 *
 */
export const NEW_TEMPLATE_DESCRIPTION = "Reusable";
/**
 * Normalized name expected from successful template creation.
 *
 * @remarks The form trims surrounding whitespace before calling the port.
 *
 */
export const CREATED_TEMPLATE_NAME = "New agreement";
/**
 * Builds an isolated template application port for presentation tests.
 *
 * @returns Spies implementing the complete template operation boundary.
 *
 * @remarks Tests configure collection and mutation results independently.
 *
 */
export function createTemplateTestPort() {
  return {
    list: vi
      .fn<TemplatePort["list"]>()
      .mockResolvedValue({ items: [TEMPLATE] }),
    create: vi.fn<TemplatePort["create"]>().mockResolvedValue(TEMPLATE),
    update: vi.fn<TemplatePort["update"]>().mockResolvedValue(TEMPLATE),
    duplicate: vi.fn<TemplatePort["duplicate"]>().mockResolvedValue(TEMPLATE),
  };
}

/**
 * Renders the template collection with caller-owned search state.
 *
 * @param templates - Template operations supplied to the page.
 *
 * @param search - Current search expression owned by the application shell.
 *
 * @returns The rendered page and search callback spy.
 *
 * @remarks The workspace ID is fixed for deterministic query assertions.
 *
 */
export function renderTemplatesPage(templates: TemplatePort, search = "") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const onSearch = vi.fn();
  const onUseTemplate = vi.fn();
  const view = render(
    <QueryClientProvider client={client}>
      <TemplatesPage
        onSearch={onSearch}
        onUseTemplate={onUseTemplate}
        search={search}
        templates={templates}
        workspaceId="workspace-a"
      />
    </QueryClientProvider>,
  );
  return { ...view, client, onSearch, onUseTemplate };
}

/**
 * Opens the create dialog and verifies its composed header and footer.
 *
 * @remarks
 * The creation test starts from an empty form after checking initial focus and
 * footer action composition.
 *
 * @param user - User-event instance driving pointer and keyboard input.
 *
 * @returns The name input and submit button owned by the open dialog.
 *
 */
export async function openTemplateCreateDialog(user: UserEvent) {
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.primaryAction }),
  );
  const dialog = screen.getByRole("dialog", {
    name: TEMPLATE_LABELS.createDialogTitle,
  });
  expect(dialog).toHaveAccessibleDescription(
    TEMPLATE_LABELS.createDialogDescription,
  );
  const dialogFooter = dialog.querySelector("footer");
  expect(dialogFooter).not.toBeNull();
  expect(
    screen.getByRole("button", { name: "common:actions.close" }),
  ).toBeInTheDocument();
  const nameInput = screen.getByLabelText(TEMPLATE_LABELS.name);
  await waitFor(() => {
    expect(nameInput).toHaveFocus();
  });
  const cancelButton = screen.getByRole("button", {
    name: TEMPLATE_LABELS.cancel,
  });
  const submit = screen.getByRole("button", { name: TEMPLATE_LABELS.create });
  expect(dialogFooter).toContainElement(cancelButton);
  expect(dialogFooter).toContainElement(submit);
  expect(
    cancelButton.compareDocumentPosition(submit) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  return { nameInput, submit };
}
