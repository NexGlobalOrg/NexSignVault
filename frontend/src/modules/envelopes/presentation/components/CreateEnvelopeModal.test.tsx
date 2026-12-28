import { Button } from "@nex-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { ErrorCodes, paginationConstraints } from "@nexsignvault/contracts";
import type { ValidationIssue } from "@nexsignvault/validation";
import type { Contact } from "@nexsignvault/validation/contacts";

import type { ContactPort } from "@/modules/contacts/application/index.js";
import type {
  EnvelopeCreateCommand,
  EnvelopeCreationResult,
} from "@/modules/envelopes/application/index.js";
import { CreateEnvelopeModal } from "@/modules/envelopes/presentation/components/CreateEnvelopeModal.js";

import type { ComponentProps } from "react";

/**
 * Keeps the create request pending long enough to exercise its disabled state.
 *
 * @remarks
 * A controlled delay makes the pending button observable in the test.
 *
 */
const CREATE_REQUEST_DELAY_MS = 75;
/**
 * Accessible label exposed while the create request is pending.
 *
 * @remarks
 * The localized text identifies the in-flight form submission.
 *
 */
const CREATE_PENDING_LABEL = "Criando rascunho…";
/**
 * Number of calls after an intentional retry following a failed request.
 *
 * @remarks
 * Pending submissions must not contribute additional calls.
 *
 */
const RETRY_REQUEST_COUNT = 2;

/**
 * Identifies the create form's document title input.
 *
 * @remarks
 * The localized label is used for accessible form queries.
 *
 */
const DOCUMENT_TITLE_LABEL = "Nome do documento";

/**
 * Localized feedback for a required field.
 *
 * @remarks
 * Used for both blur and submission validation.
 *
 */
const REQUIRED_FIELD_ERROR = "Este campo é obrigatório.";

/**
 * Identifies the create form's first participant email input.
 *
 * @remarks
 * The localized label is used for accessible form queries.
 *
 */
const RECIPIENT_EMAIL_LABEL = "E-mail do primeiro participante";

/**
 * Supplies the document title used in the pending-submit test.
 *
 * @remarks
 * The same value is checked before and after the failed request.
 *
 */
const DOCUMENT_TITLE = "Acordo de prestação de serviços";

/**
 * Supplies the participant address used in the pending-submit test.
 *
 * @remarks
 * The same value is checked before and after the failed request.
 *
 */
const RECIPIENT_EMAIL = "person@example.com";
/**
 * Workspace scope supplied by the app shell in modal tests.
 *
 * @remarks
 * The query key must include the same scope as the production composition.
 *
 */
const WORKSPACE_ID = "workspace-a";

/**
 * Creates an empty paginated contact collection matching the list port.
 *
 * @remarks
 * The contact list port returns pagination metadata alongside its items, so
 * modal tests must resolve the same validated response shape as the server.
 *
 * @param items - Contact records included on the single response page.
 *
 * @returns A paginated collection whose totals match the supplied contacts.
 *
 */
function createContactCollectionFixture(items: readonly Contact[]) {
  const hasItems = items.length > 0;
  return {
    items: [...items],
    page: paginationConstraints.defaultPage,
    pageSize: paginationConstraints.defaultPageSize,
    totalItems: items.length,
    totalPages: hasItems ? 1 : 0,
  };
}

/**
 * Creates a deterministic contact list capability for modal rendering.
 *
 * @remarks
 * Tests opt into successful, failed, or retrying HTTP-port outcomes.
 *
 * @returns A typed contact list mock.
 *
 */
function createContactList() {
  return vi
    .fn<ContactPort["list"]>()
    .mockResolvedValue(createContactCollectionFixture([]));
}

/**
 * Renders the envelope modal with an isolated query client and contact port.
 *
 * @remarks
 * Disabling query retries keeps the mock request's error and recovery states
 * deterministic while preserving the production query lifecycle.
 *
 * @param props - Optional modal callbacks and contact response behavior.
 *
 * @param strictMode - Whether to render the modal under React Strict Mode.
 *
 * @returns The testing-library render result.
 *
 */
function renderCreateEnvelopeModal(
  props: Partial<ComponentProps<typeof CreateEnvelopeModal>> = {},
  strictMode = false,
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const modal = (
    <CreateEnvelopeModal
      listContacts={props.listContacts ?? createContactList()}
      onClose={props.onClose ?? vi.fn()}
      onCreate={props.onCreate ?? vi.fn()}
      workspaceId={props.workspaceId ?? WORKSPACE_ID}
    />
  );
  const modalContent = strictMode ? <StrictMode>{modal}</StrictMode> : modal;

  return render(
    <QueryClientProvider client={queryClient}>
      {modalContent}
    </QueryClientProvider>,
  );
}

/**
 * Builds a failed creation result for modal tests.
 *
 * @remarks
 * The result uses the validation-failed code with the supplied field issues.
 *
 * @param issues - Field issues to include in the result.
 *
 * @returns A failed envelope creation result.
 *
 */
function rejectedResult(
  issues: ValidationIssue[] = [],
): EnvelopeCreationResult {
  return {
    success: false,
    error: {
      errorCode: ErrorCodes.ValidationFailed,
      fieldErrors: issues,
    },
  };
}

/**
 * Builds a successful creation result for modal tests.
 *
 * @remarks
 * The success payload matches the canonical draft response contract.
 *
 * @returns A created draft envelope matching the canonical response contract.
 *
 */
function createdResult(): EnvelopeCreationResult {
  return {
    success: true,
    data: {
      createdAt: "2026-12-26T12:00:00.000Z",
      id: "NX-2025-999",
      recipientEmail: RECIPIENT_EMAIL,
      status: "draft",
      title: DOCUMENT_TITLE,
    },
  };
}

/**
 * Creates a mock envelope creation function with a fixed result.
 *
 * @remarks
 * Each call resolves to the supplied result for the modal tests.
 *
 * @param result - Result returned by the mock.
 *
 * @returns The configured asynchronous mock function.
 *
 */
function createEnvelopeMock(result: EnvelopeCreationResult) {
  return vi
    .fn<(request: EnvelopeCreateCommand) => Promise<EnvelopeCreationResult>>()
    .mockResolvedValue(result);
}

/**
 * Waits briefly before returning a failed creation result.
 *
 * @remarks
 * The delay exposes the submit action's pending state to the test.
 *
 * @returns A rejected creation result after the controlled delay.
 *
 */
function createDelayedFailure(): Promise<EnvelopeCreationResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(rejectedResult());
    }, CREATE_REQUEST_DELAY_MS);
  });
}

afterEach(cleanup);

it("does not validate the initial field while Strict Mode initializes focus", async () => {
  render(<Button>Open</Button>);
  screen.getByRole("button", { name: "Open" }).focus();
  renderCreateEnvelopeModal({}, true);

  const title = screen.getByLabelText(DOCUMENT_TITLE_LABEL);
  expect(document.activeElement).toBe(title);
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.queryByRole("alert")).toBeNull();

  fireEvent.blur(title);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    REQUIRED_FIELD_ERROR,
  );
});

it("does not disclose the backend implementation in the envelope form", () => {
  renderCreateEnvelopeModal();

  expect(screen.queryByText(/API simulada|simulated API/i)).toBeNull();
});

it.each(["Cancelar", "Fechar"])(
  "keeps the initial field focused when pointer dismissal begins with %s",
  async (label) => {
    const user = userEvent.setup();
    renderCreateEnvelopeModal();
    const title = screen.getByLabelText(DOCUMENT_TITLE_LABEL);
    const dismiss = screen.getByRole("button", { name: label });

    await user.pointer({ keys: "[MouseLeft>]", target: dismiss });
    expect(document.activeElement).toBe(title);
    expect(screen.queryByRole("alert")).toBeNull();
    await user.pointer("[/MouseLeft]");
  },
);

it("CreateEnvelopeModal blocks invalid submissions and announces validation errors", async () => {
  const onCreate = createEnvelopeMock(rejectedResult());

  renderCreateEnvelopeModal({ onCreate });
  fireEvent.click(screen.getByRole("button", { name: /Criar rascunho/ }));

  const alerts = await screen.findAllByRole("alert");
  const alertText = alerts.map((alert) => alert.textContent);

  expect(alertText).toContain(REQUIRED_FIELD_ERROR);
  expect(onCreate).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText(DOCUMENT_TITLE_LABEL), {
    target: { value: DOCUMENT_TITLE },
  });
  fireEvent.change(screen.getByLabelText(RECIPIENT_EMAIL_LABEL), {
    target: { value: RECIPIENT_EMAIL },
  });
  fireEvent.click(screen.getByRole("button", { name: /Criar rascunho/ }));
  await waitFor(() => {
    expect(onCreate).toHaveBeenCalledOnce();
  });
});

it("CreateEnvelopeModal exposes server-side field errors accessibly", async () => {
  const onCreate = createEnvelopeMock(
    rejectedResult([
      {
        field: "recipientEmail",
        errorCode: ErrorCodes.InvalidEmail,
      },
    ]),
  );

  renderCreateEnvelopeModal({ onCreate });
  fireEvent.change(screen.getByLabelText(DOCUMENT_TITLE_LABEL), {
    target: { value: "Acordo de serviços" },
  });
  fireEvent.change(screen.getByLabelText(RECIPIENT_EMAIL_LABEL), {
    target: { value: RECIPIENT_EMAIL },
  });
  fireEvent.click(screen.getByRole("button", { name: /Criar rascunho/ }));

  expect(
    await screen.findByText("Informe um endereço de e-mail válido."),
  ).toBeTruthy();
  expect(onCreate).toHaveBeenCalledOnce();
});

it("announces pending creation, prevents duplicate submission, and preserves values", async () => {
  const onCreate = vi.fn(createDelayedFailure);

  renderCreateEnvelopeModal({ onCreate });
  const titleInput =
    screen.getByLabelText<HTMLInputElement>(DOCUMENT_TITLE_LABEL);
  const recipientInput = screen.getByLabelText<HTMLInputElement>(
    RECIPIENT_EMAIL_LABEL,
  );
  fireEvent.change(titleInput, {
    target: { value: DOCUMENT_TITLE },
  });
  fireEvent.change(recipientInput, {
    target: { value: RECIPIENT_EMAIL },
  });

  const submitButton = screen.getByRole("button", { name: /Criar rascunho/ });
  const form = submitButton.closest("form");
  if (form === null) {
    throw new Error("The create button must belong to a form.");
  }
  fireEvent.click(submitButton);
  fireEvent.submit(form);

  const status = await screen.findByRole("status", {
    name: CREATE_PENDING_LABEL,
  });
  expect(status).toBeTruthy();
  expect(submitButton.hasAttribute("disabled")).toBe(true);
  expect(titleInput.value).toBe(DOCUMENT_TITLE);
  expect(recipientInput.value).toBe(RECIPIENT_EMAIL);

  fireEvent.click(submitButton);
  expect(onCreate).toHaveBeenCalledOnce();

  await act(async () => {
    fireEvent.submit(form);
    fireEvent.submit(form);
    await Promise.resolve();
  });
  expect(onCreate).toHaveBeenCalledOnce();

  expect(await screen.findByRole("alert")).toBeTruthy();

  expect(titleInput.value).toBe(DOCUMENT_TITLE);
  expect(recipientInput.value).toBe(RECIPIENT_EMAIL);
  await waitFor(() => {
    expect(submitButton).toBeEnabled();
  });
  fireEvent.click(submitButton);
  await waitFor(() => {
    expect(onCreate).toHaveBeenCalledTimes(RETRY_REQUEST_COUNT);
  });
  expect(await screen.findByRole("alert")).toBeTruthy();
});

it("keeps the form open during creation and allows dismissal after failure", async () => {
  let resolvePending: ((result: EnvelopeCreationResult) => void) | undefined;
  const pending = new Promise<EnvelopeCreationResult>((resolve) => {
    resolvePending = resolve;
  });
  const onClose = vi.fn();
  renderCreateEnvelopeModal({ onClose, onCreate: () => pending });
  fireEvent.change(screen.getByLabelText(DOCUMENT_TITLE_LABEL), {
    target: { value: DOCUMENT_TITLE },
  });
  fireEvent.change(screen.getByLabelText(RECIPIENT_EMAIL_LABEL), {
    target: { value: RECIPIENT_EMAIL },
  });
  fireEvent.click(screen.getByRole("button", { name: /Criar rascunho/ }));
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  await screen.findByRole("status", { name: CREATE_PENDING_LABEL });

  const closeButton = screen.getByRole("button", { name: "Fechar" });
  const cancelButton = screen.getByRole("button", { name: "Cancelar" });
  expect(closeButton).toBeDisabled();
  expect(cancelButton).toBeDisabled();
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  const backdrop = screen.getByRole("dialog").parentElement;
  if (backdrop === null) {
    throw new Error("The dialog must have a backdrop.");
  }
  fireEvent.mouseDown(backdrop);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();

  const finishRequest = resolvePending;
  const isResolverMissing = finishRequest === undefined;
  if (isResolverMissing) {
    throw new Error("The create request was not initialized.");
  }
  await act(async () => {
    finishRequest(rejectedResult());
    await pending;
  });
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  await waitFor(() => {
    expect(cancelButton).toBeEnabled();
  });
  fireEvent.click(cancelButton);
  await waitFor(() => {
    expect(onClose).toHaveBeenCalledOnce();
  });
});

it("closes the modal after a successful creation request", async () => {
  const onClose = vi.fn();
  const onCreate = createEnvelopeMock(createdResult());
  renderCreateEnvelopeModal({ onClose, onCreate });
  fireEvent.change(screen.getByLabelText(DOCUMENT_TITLE_LABEL), {
    target: { value: DOCUMENT_TITLE },
  });
  fireEvent.change(screen.getByLabelText(RECIPIENT_EMAIL_LABEL), {
    target: { value: RECIPIENT_EMAIL },
  });

  fireEvent.click(screen.getByRole("button", { name: /Criar rascunho/ }));

  await waitFor(() => {
    expect(onClose).toHaveBeenCalledOnce();
  });
  expect(screen.queryByRole("dialog")).toBeNull();
});
