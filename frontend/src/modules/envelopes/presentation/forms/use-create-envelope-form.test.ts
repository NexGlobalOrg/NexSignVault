import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { useCreateEnvelopeForm } from "@/modules/envelopes/presentation/forms/use-create-envelope-form.js";

it("starts blank and validates both required fields with the shared resolver", async () => {
  const { result } = renderHook(() => {
    const form = useCreateEnvelopeForm();
    return { errors: form.formState.errors, form };
  });

  expect(result.current.form.getValues()).toEqual({
    title: "",
    recipientEmail: "",
  });

  let isValid = true;
  await act(async () => {
    isValid = await result.current.form.trigger();
  });

  expect(isValid).toBe(false);
  expect(result.current.errors.title).toBeDefined();
  expect(result.current.errors.recipientEmail).toBeDefined();
});
