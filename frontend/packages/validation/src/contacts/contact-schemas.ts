import { z } from "zod";

/**
 * Shared limits and runtime validation for workspace contacts.
 *
 * @remarks
 * Controllers and API adapters use these bounds for consistent record
 * validation across mocked and production HTTP implementations.
 *
 */
export const contactConstraints = {
  maximumNameLength: 120,
  maximumEmailLength: 254,
  maximumCompanyLength: 160,
} as const;

/**
 * Validates contact metadata returned by contact operations.
 *
 * @remarks
 * Strict object validation rejects unknown fields at the HTTP boundary.
 *
 */
export const contactSchema = z.strictObject({
  id: z.uuid(),
  name: z
    .string()
    .min(1)
    .max(contactConstraints.maximumNameLength)
    .regex(/\S/u),
  email: z.email().max(contactConstraints.maximumEmailLength),
  company: z.string().max(contactConstraints.maximumCompanyLength),
  status: z.enum(["active", "archived"]),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/**
 * Validates a contact creation request.
 *
 * @remarks
 * The name and valid email are required; company may be omitted.
 *
 */
export const createContactSchema = z.strictObject({
  name: z
    .string()
    .min(1)
    .max(contactConstraints.maximumNameLength)
    .regex(/\S/u),
  email: z.email().max(contactConstraints.maximumEmailLength),
  company: z.string().max(contactConstraints.maximumCompanyLength).optional(),
});

/**
 * Validates a contact update or archive transition.
 *
 * @remarks
 * Updates must include at least one supported metadata or lifecycle field.
 *
 */
export const updateContactSchema = z
  .strictObject({
    name: z
      .string()
      .min(1)
      .max(contactConstraints.maximumNameLength)
      .regex(/\S/u)
      .optional(),
    email: z.email().max(contactConstraints.maximumEmailLength).optional(),
    company: z.string().max(contactConstraints.maximumCompanyLength).optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    error: "At least one field is required.",
  });

/**
 * Validates a contact collection response.
 *
 * @remarks
 * List operations use this schema to guarantee complete API records.
 *
 */
export const contactCollectionSchema = z.strictObject({
  items: z.array(contactSchema),
});

/**
 * Contact record type inferred from the canonical runtime schema.
 *
 * @remarks
 * Consumers use this type so static records remain aligned with runtime checks.
 *
 */
export type Contact = z.infer<typeof contactSchema>;
/**
 * Contact collection type inferred from the canonical runtime schema.
 *
 * @remarks
 * List consumers receive the same validated item array shape as the API.
 *
 */
export type ContactCollection = z.infer<typeof contactCollectionSchema>;
