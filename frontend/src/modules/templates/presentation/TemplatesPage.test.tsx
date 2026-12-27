import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePort } from "@/modules/templates/application/index.js";
import { TemplatesPage } from "@/modules/templates/presentation/index.js";
import {
  CREATED_TEMPLATE_NAME,
  createTemplateTestPort,
  NEW_TEMPLATE_DESCRIPTION,
  openTemplateCreateDialog,
  REFRESHED_LIST_CALLS,
  renderTemplatesPage,
  TEMPLATE,
  TEMPLATE_ACTIONS_TRIGGER,
  TEMPLATE_LABELS,
  UPDATED_TEMPLATE_NAME,
} from "@/test-utils/templates-page.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", async () => {
  const translationModule = await import("@/test-utils/translation-mock.js");
  return translationModule.default;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("loads the status restored from the templates URL", async () => {
  window.history.replaceState(null, "", "/templates?status=published#list");
  const templates = createTemplateTestPort();
  renderTemplatesPage(templates);
  await waitFor(() => {
    expect(templates.list).toHaveBeenCalledWith(
      "",
      "published",
      expect.any(AbortSignal),
    );
  });
  expect(window.location.hash).toBe("#list");
});

it("creates templates through the port and reloads after successful creation", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  let resolveCreate: ((template: Template) => void) | undefined;
  templates.create.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
  );
  renderTemplatesPage(templates);

  const { nameInput, submit } = await openTemplateCreateDialog(user);
  await user.type(nameInput, "   ");
  expect(
    screen.getByRole("button", { name: TEMPLATE_LABELS.create }),
  ).toBeDisabled();
  await user.clear(nameInput);
  await user.type(nameInput, ` ${CREATED_TEMPLATE_NAME} `);
  await user.type(
    screen.getByLabelText(TEMPLATE_LABELS.description),
    NEW_TEMPLATE_DESCRIPTION,
  );
  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(templates.create).toHaveBeenCalledOnce();
  expect(submit).toBeDisabled();
  expect(
    screen.getByRole("status", { name: "secondary:templates.saving" }),
  ).toBeInTheDocument();
  resolveCreate?.(TEMPLATE);

  await waitFor(() => {
    expect(templates.create).toHaveBeenCalledWith(
      { name: CREATED_TEMPLATE_NAME, description: NEW_TEMPLATE_DESCRIPTION },
      expect.any(AbortSignal),
    );
    expect(templates.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
    expect(screen.queryByLabelText(TEMPLATE_LABELS.description)).toBeNull();
  });
});

it("filters, edits, duplicates, and archives templates through the port", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  renderTemplatesPage(templates);
  await screen.findByText(TEMPLATE.name);

  await user.click(
    screen.getByRole("combobox", { name: /secondary:templates\.statusFilter/ }),
  );
  await user.click(
    await screen.findByRole("option", { name: TEMPLATE_LABELS.published }),
  );
  await waitFor(() => {
    expect(templates.list).toHaveBeenLastCalledWith(
      "",
      "published",
      expect.any(AbortSignal),
    );
  });

  await user.click(
    screen.getByRole("button", { name: TEMPLATE_ACTIONS_TRIGGER }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: TEMPLATE_LABELS.edit }),
  );
  const nameInput = screen.getByLabelText(TEMPLATE_LABELS.name);
  await user.clear(nameInput);
  await user.type(nameInput, UPDATED_TEMPLATE_NAME);
  await user.click(screen.getByRole("button", { name: TEMPLATE_LABELS.save }));
  await waitFor(() => {
    expect(templates.update).toHaveBeenCalledWith(
      TEMPLATE.id,
      { name: UPDATED_TEMPLATE_NAME, description: TEMPLATE.description },
      expect.any(AbortSignal),
    );
  });
});

it("publishes drafts and opens envelope creation for published templates", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  const published = { ...TEMPLATE, status: "published" as const };
  let resolveUpdate: ((template: Template) => void) | undefined;
  templates.update.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveUpdate = resolve;
      }),
  );
  templates.list
    .mockResolvedValueOnce({ items: [TEMPLATE] })
    .mockResolvedValue({ items: [published] });
  const { onUseTemplate } = renderTemplatesPage(templates);
  await screen.findByText(TEMPLATE.name);

  const publish = screen.getByRole("button", { name: TEMPLATE_LABELS.publish });
  fireEvent.click(publish);
  fireEvent.click(publish);
  expect(templates.update).toHaveBeenCalledOnce();
  expect(publish).toBeDisabled();
  expect(
    screen.getByRole("status", { name: "secondary:templates.publishing" }),
  ).toBeInTheDocument();
  resolveUpdate?.(published);
  expect(templates.update).toHaveBeenCalledWith(
    TEMPLATE.id,
    { status: "published" },
    expect.any(AbortSignal),
  );
  await screen.findByRole("button", { name: TEMPLATE_LABELS.use });
  await user.click(screen.getByRole("button", { name: TEMPLATE_LABELS.use }));
  expect(onUseTemplate).toHaveBeenCalledWith(TEMPLATE.id);
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_ACTIONS_TRIGGER }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: TEMPLATE_LABELS.archive }),
  );
  expect(templates.update).toHaveBeenLastCalledWith(
    TEMPLATE.id,
    { status: "archived" },
    expect.any(AbortSignal),
  );
});

/**
 * Verifies pending collection requests show contextual loading feedback.
 *
 * @remarks A permanently pending test request keeps the skeleton observable.
 *
 */
it("shows loading while the initial collection request is pending", () => {
  const templates = createTemplateTestPort();
  templates.list.mockImplementation(() => new Promise(() => undefined));
  renderTemplatesPage(templates);
  expect(screen.getByText(TEMPLATE_LABELS.loading)).toBeInTheDocument();
  const region = screen.getByRole("region", { name: TEMPLATE_LABELS.loading });
  expect(region).toHaveAttribute("aria-busy", "true");
  expect(region.querySelector("button, a, input")).toBeNull();
});

it("keeps loaded templates visible during a background refresh", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  renderTemplatesPage(templates);
  expect(await screen.findByText(TEMPLATE.name)).toBeInTheDocument();
  templates.list.mockImplementation(() => new Promise(() => undefined));
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_ACTIONS_TRIGGER }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: TEMPLATE_LABELS.duplicate }),
  );
  await waitFor(() => {
    expect(templates.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(templates.duplicate).toHaveBeenCalledWith(
    TEMPLATE.id,
    expect.any(AbortSignal),
  );
  expect(screen.getByText(TEMPLATE.name)).toBeInTheDocument();
  expect(screen.queryByText(TEMPLATE_LABELS.loading)).not.toBeInTheDocument();
});

it("does not display an old empty result for a new filter", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  templates.list.mockResolvedValueOnce({ items: [] });
  renderTemplatesPage(templates);
  expect(await screen.findByText(TEMPLATE_LABELS.empty)).toBeInTheDocument();
  templates.list.mockImplementation(() => new Promise(() => undefined));
  await user.click(
    screen.getByRole("combobox", { name: /secondary:templates\.statusFilter/ }),
  );
  await user.click(
    await screen.findByRole("option", { name: TEMPLATE_LABELS.published }),
  );
  expect(screen.queryByText(TEMPLATE_LABELS.empty)).not.toBeInTheDocument();
  expect(screen.getByText(TEMPLATE_LABELS.loading)).toBeInTheDocument();
});

it("ignores an aborted template response that resolves after a workspace change", async () => {
  const templates = createTemplateTestPort();
  let resolveResponse:
    ((value: Awaited<ReturnType<TemplatePort["list"]>>) => void) | undefined;
  const pending = new Promise<Awaited<ReturnType<TemplatePort["list"]>>>(
    (resolve) => {
      resolveResponse = resolve;
    },
  );
  templates.list
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce({ items: [] });
  const view = renderTemplatesPage(templates);
  const oldSignal = templates.list.mock.calls[0]?.[2];
  view.rerender(
    <QueryClientProvider client={view.client}>
      <TemplatesPage
        onSearch={view.onSearch}
        onUseTemplate={view.onUseTemplate}
        search=""
        templates={templates}
        workspaceId="workspace-b"
      />
    </QueryClientProvider>,
  );
  expect(screen.queryByText(TEMPLATE.name)).not.toBeInTheDocument();
  expect(screen.getByText(TEMPLATE_LABELS.loading)).toBeInTheDocument();
  expect(oldSignal?.aborted).toBe(true);
  expect(await screen.findByText(TEMPLATE_LABELS.empty)).toBeInTheDocument();
  await act(async () => {
    resolveResponse?.({ items: [TEMPLATE] });
    await pending;
  });
  expect(screen.queryByText(TEMPLATE.name)).not.toBeInTheDocument();
});

it("shows recoverable feedback after a collection request fails", async () => {
  const failedTemplates = createTemplateTestPort();
  failedTemplates.list.mockRejectedValue(new Error("request failed"));
  renderTemplatesPage(failedTemplates);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    TEMPLATE_LABELS.error,
  );
});
