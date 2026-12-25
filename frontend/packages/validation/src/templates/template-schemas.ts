import { z } from "zod";

/**
 * Shared limits and runtime validation for workspace templates.
 *
 * @remarks
 * Controllers and API adapters use the same bounds to keep accepted records
 * consistent across mock persistence and real-server responses.
 *
 */
export const templateConstraints = {
  maximumNameLength: 120,
  maximumDescriptionLength: 2_000,
} as const;

/**
 * Validates a template status accepted by the template API.
 *
 * @remarks
 * The enum mirrors the lifecycle values exposed by the template contract.
 *
 */
export const templateStatusSchema = z.enum(["draft", "published", "archived"]);

/**
 * Validates template metadata returned by template operations.
 *
 * @remarks
 * Strict object validation rejects unexpected fields at the HTTP boundary.
 *
 */
export const templateSchema = z.strictObject({
  id: z.uuid(),
  name: z
    .string()
    .min(1)
    .max(templateConstraints.maximumNameLength)
    .regex(/\S/u),
  description: z.string().max(templateConstraints.maximumDescriptionLength),
  status: templateStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/**
 * Validates a template creation request.
 *
 * @remarks
 * The name is required and descriptions may be omitted for new drafts.
 *
 */
export const createTemplateSchema = z.strictObject({
  name: z
    .string()
    .min(1)
    .max(templateConstraints.maximumNameLength)
    .regex(/\S/u),
  description: z
    .string()
    .max(templateConstraints.maximumDescriptionLength)
    .optional(),
});

/**
 * Validates a template update or archive transition.
 *
 * @remarks
 * Updates must include at least one supported metadata or lifecycle field.
 *
 */
export const updateTemplateSchema = z
  .strictObject({
    name: z
      .string()
      .min(1)
      .max(templateConstraints.maximumNameLength)
      .regex(/\S/u)
      .optional(),
    description: z
      .string()
      .max(templateConstraints.maximumDescriptionLength)
      .optional(),
    status: z.enum(["draft", "published", "archived"]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    error: "At least one field is required.",
  });

/**
 * Validates a template collection response.
 *
 * @remarks
 * Response validation ensures list operations return complete API records.
 *
 */
export const templateCollectionSchema = z.strictObject({
  items: z.array(templateSchema),
});

/**
 * Template record type inferred from the canonical runtime schema.
 *
 * @remarks
 * Consumers use this type so static records remain aligned with runtime checks.
 *
 */
export type Template = z.infer<typeof templateSchema>;
/**
 * Template collection type inferred from the canonical runtime schema.
 *
 * @remarks
 * List consumers receive the same validated item array shape as the API.
 *
 */
export type TemplateCollection = z.infer<typeof templateCollectionSchema>;
