import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { createEnvelopeRequestSchema } from "@nexsignvault/validation/envelopes";

import type { EnvelopeCreateCommand } from "@/modules/envelopes/application/index.js";

/**
 * Initializes the create-envelope form and its validation resolver.
 *
 * @remarks
 * Both fields start empty and validation is triggered on blur.
 *
 * @returns The react-hook-form controls for the creation form.
 *
 */
export function useCreateEnvelopeForm() {
  return useForm<EnvelopeCreateCommand, undefined, EnvelopeCreateCommand>({
    defaultValues: {
      title: "",
      recipientEmail: "",
    },
    mode: "onBlur",
    resolver: zodResolver(createEnvelopeRequestSchema),
  });
}
