import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import type { Template } from "@nexsignvault/validation/templates";

import type { TemplatePort } from "@/modules/templates/application/template-port.js";
import { TemplatesPage } from "@/modules/templates/presentation/TemplatesPage.js";

vi.mock("@/i18n/use-nexsignvault-translation.js", () => ({
  useNexSignVaultTranslation: () => ({
    language: "en",
    t: (key: string) => key,
    translateErrorCode: (code: string) => code,
  }),
}));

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
const TEMPLATE: Template = {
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
const TEMPLATE_LABELS = {
  name: "secondary:templates.name",
  description: "secondary:templates.descriptionLabel",
  create: "secondary:templates.create",
  primaryAction: "secondary:templates.primaryAction",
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
 * Count of collection reads after a successful creation mutation.
 *
 * @remarks Creation follows the initial list request with one refresh.
 *
 */
const REFRESHED_LIST_CALLS = 2;
/**
 * Replacement name entered in the shared template editor.
 *
 * @remarks The port receives this exact user-selected value.
 *
 */
const UPDATED_TEMPLATE_NAME = "Updated agreement";
/**
 * Description used by the template creation form.
 *
 * @remarks The test verifies form text reaches the application port.
 *
 */
const NEW_TEMPLATE_DESCRIPTION = "Reusable";
/**
 * Normalized name expected from successful template creation.
 *
 * @remarks The form trims surrounding whitespace before calling the port.
 *
 */
const CREATED_TEMPLATE_NAME = "New agreement";
/**
 * Builds an isolated template application port for presentation tests.
 *
 * @returns Spies implementing the complete template operation boundary.
 *
 * @remarks Tests configure collection and mutation results independently.
 *
 */
function createTemplateTestPort() {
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
function renderTemplatesPage(templates: TemplatePort, search = "") {
  const onSearch = vi.fn();
  const onUseTemplate = vi.fn();
  const view = render(
    <TemplatesPage
      onSearch={onSearch}
      onUseTemplate={onUseTemplate}
      search={search}
      templates={templates}
      workspaceId="workspace-a"
    />,
  );
  return { ...view, onSearch, onUseTemplate };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("creates templates through the port and reloads after successful creation", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  renderTemplatesPage(templates);

  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.primaryAction }),
  );
  const nameInput = screen.getByLabelText(TEMPLATE_LABELS.name);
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
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.create }),
  );

  await waitFor(() => {
    expect(templates.create).toHaveBeenCalledWith(
      { name: CREATED_TEMPLATE_NAME, description: NEW_TEMPLATE_DESCRIPTION },
      expect.any(AbortSignal),
    );
    expect(templates.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(
    screen.queryByLabelText(TEMPLATE_LABELS.description),
  ).not.toBeInTheDocument();
});

it("filters, edits, duplicates, and archives templates through the port", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  const { onSearch } = renderTemplatesPage(templates);
  await screen.findByText(TEMPLATE.name);

  fireEvent.change(screen.getByLabelText(TEMPLATE_LABELS.search), {
    target: { value: TEMPLATE.name },
  });
  expect(onSearch).toHaveBeenCalledWith(TEMPLATE.name);
  await user.click(
    screen.getByRole("button", {
      name: TEMPLATE_LABELS.published,
    }),
  );
  await waitFor(() => {
    expect(templates.list).toHaveBeenLastCalledWith(
      "",
      "published",
      expect.any(AbortSignal),
    );
  });

  await user.click(screen.getByRole("button", { name: TEMPLATE_LABELS.edit }));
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
  templates.update.mockResolvedValue(published);
  templates.list
    .mockResolvedValueOnce({ items: [TEMPLATE] })
    .mockResolvedValue({ items: [published] });
  const { onUseTemplate } = renderTemplatesPage(templates);
  await screen.findByText(TEMPLATE.name);

  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.publish }),
  );
  expect(templates.update).toHaveBeenCalledWith(
    TEMPLATE.id,
    { status: "published" },
    expect.any(AbortSignal),
  );
  await screen.findByRole("button", { name: TEMPLATE_LABELS.use });
  await user.click(screen.getByRole("button", { name: TEMPLATE_LABELS.use }));
  expect(onUseTemplate).toHaveBeenCalledWith(TEMPLATE.id);
});

/**
 * Verifies template copy and archive actions use the workspace port.
 *
 * @remarks Both actions preserve the selected template identifier.
 *
 */
it("duplicates and archives templates through the port", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  renderTemplatesPage(templates);
  await screen.findByText(TEMPLATE.name);
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.duplicate }),
  );
  expect(templates.duplicate).toHaveBeenCalledWith(
    TEMPLATE.id,
    expect.any(AbortSignal),
  );
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.archive }),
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
    screen.getByRole("button", { name: TEMPLATE_LABELS.duplicate }),
  );
  await waitFor(() => {
    expect(templates.list).toHaveBeenCalledTimes(REFRESHED_LIST_CALLS);
  });
  expect(screen.getByText(TEMPLATE.name)).toBeInTheDocument();
  expect(screen.queryByText(TEMPLATE_LABELS.loading)).not.toBeInTheDocument();
});

it("shows empty feedback after a successful empty collection response", async () => {
  const templates = createTemplateTestPort();
  templates.list.mockResolvedValue({ items: [] });
  renderTemplatesPage(templates);
  expect(await screen.findByText(TEMPLATE_LABELS.empty)).toBeInTheDocument();
});

it("does not display an old empty result for a new filter", async () => {
  const user = userEvent.setup();
  const templates = createTemplateTestPort();
  templates.list.mockResolvedValueOnce({ items: [] });
  renderTemplatesPage(templates);
  expect(await screen.findByText(TEMPLATE_LABELS.empty)).toBeInTheDocument();
  templates.list.mockImplementation(() => new Promise(() => undefined));
  await user.click(
    screen.getByRole("button", { name: TEMPLATE_LABELS.published }),
  );
  expect(screen.queryByText(TEMPLATE_LABELS.empty)).not.toBeInTheDocument();
  expect(screen.getByText(TEMPLATE_LABELS.loading)).toBeInTheDocument();
});

it("does not expose templates from the previous workspace while loading", async () => {
  const templates = createTemplateTestPort();
  const view = renderTemplatesPage(templates);
  expect(await screen.findByText(TEMPLATE.name)).toBeInTheDocument();
  templates.list.mockImplementation(() => new Promise(() => undefined));
  view.rerender(
    <TemplatesPage
      onSearch={view.onSearch}
      onUseTemplate={view.onUseTemplate}
      search=""
      templates={templates}
      workspaceId="workspace-b"
    />,
  );
  expect(screen.queryByText(TEMPLATE.name)).not.toBeInTheDocument();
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
    <TemplatesPage
      onSearch={view.onSearch}
      onUseTemplate={view.onUseTemplate}
      search=""
      templates={templates}
      workspaceId="workspace-b"
    />,
  );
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
