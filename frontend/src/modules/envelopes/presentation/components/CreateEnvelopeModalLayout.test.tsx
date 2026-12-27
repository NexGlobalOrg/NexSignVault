import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { paginationConstraints } from "@nexsignvault/contracts";

import type { ContactPort } from "@/modules/contacts/application/index.js";
import { CreateEnvelopeModalLayout } from "@/modules/envelopes/presentation/components/CreateEnvelopeModalLayout.js";
import { useCreateEnvelopeForm } from "@/modules/envelopes/presentation/forms/use-create-envelope-form.js";

vi.mock("@/shared/hooks/use-dialog-focus.js", () => ({
  useDialogFocus: vi.fn(),
}));

afterEach(cleanup);

it("keeps backdrop closure distinct from interaction inside the accessible dialog", () => {
  const onClose = vi.fn();
  const listContacts = vi.fn<ContactPort["list"]>().mockResolvedValue({
    items: [],
    page: paginationConstraints.defaultPage,
    pageSize: paginationConstraints.defaultPageSize,
    totalItems: 0,
    totalPages: 0,
  });
  const contactPicker = { listContacts };
  const formHook = renderHook(() => useCreateEnvelopeForm());

  render(
    <CreateEnvelopeModalLayout
      form={formHook.result.current}
      contactPicker={contactPicker}
      isClosing={false}
      onClose={onClose}
      onSubmit={vi.fn(() => Promise.resolve())}
      t={(key) => key}
      translateErrorCode={(errorCode) => errorCode}
    />,
  );

  const dialog = screen.getByRole("dialog", {
    name: "envelopes:envelope.create.title",
  });
  expect(fireEvent.mouseDown(dialog)).toBe(true);
  expect(onClose).not.toHaveBeenCalled();

  const backdrop = document.querySelector(".modal-backdrop");
  expect(backdrop).not.toBeNull();
  if (backdrop !== null) {
    expect(fireEvent.mouseDown(backdrop)).toBe(false);
  }
  expect(onClose).toHaveBeenCalledOnce();
});
