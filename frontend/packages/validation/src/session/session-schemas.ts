import { z } from "zod";

import { isValidIanaTimeZone } from "@/time/index.js";

/**
 * Maximum lengths accepted for values returned by the session API.
 *
 * @remarks
 * These bounds keep identity and permission data safe for presentation and
 * transport validation.
 *
 */
const SESSION_VALUE_LIMITS = {
  identifier: 128,
  name: 120,
  firstName: 100,
  lastName: 100,
  displayName: 201,
  email: 254,
  initials: 3,
  permission: 100,
} as const;
/**
 * Minimum length for required non-empty session strings.
 *
 * @remarks
 * Required string fields must contain at least one character.
 *
 */
const MIN_REQUIRED_STRING_LENGTH = 1;

/**
 * Validates the authenticated user identity returned by the session API.
 *
 * @remarks
 * Strict validation prevents undocumented identity fields from crossing the
 * HTTP boundary.
 *
 */
export const sessionUserSchema = z.strictObject({
  id: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.identifier),
  firstName: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.firstName),
  lastName: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.lastName),
  displayName: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.displayName),
  email: z.email().max(SESSION_VALUE_LIMITS.email),
  initials: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.initials),
  avatarUrl: z.url().optional(),
});

/**
 * Validates one workspace membership returned by the session API.
 *
 * @remarks
 * Role and plan values remain machine data until presentation translates them.
 *
 */
export const sessionWorkspaceSchema = z.strictObject({
  id: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.identifier),
  name: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.name),
  initials: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.initials),
  organizationName: z
    .string()
    .min(MIN_REQUIRED_STRING_LENGTH)
    .max(SESSION_VALUE_LIMITS.name),
  role: z.enum(["owner", "admin", "member", "viewer"]),
  plan: z.enum(["free", "business", "enterprise"]),
});

/**
 * Validates the authenticated user's automatic or manual timezone preference.
 *
 * @remarks
 * Automatic mode intentionally stores no zone so it can resolve from each
 * device's current browser timezone. Manual mode accepts only Intl-supported
 * IANA identifiers, never numeric offsets.
 *
 */
export const timeZonePreferenceSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("automatic") }),
  z.strictObject({
    mode: z.literal("manual"),
    zone: z.string().refine(isValidIanaTimeZone, {
      error: "Expected a valid IANA timezone identifier.",
    }),
  }),
]);

/**
 * Validated Automatic or Manual IANA timezone preference.
 *
 * @remarks Automatic has no stored zone; Manual carries exactly one validated IANA identifier.
 *
 */
export type TimeZonePreference = z.infer<typeof timeZonePreferenceSchema>;

/**
 * Validates preferences that affect application-level presentation.
 *
 * @remarks
 * Language and timezone modes are constrained to the supported user settings.
 *
 */
export const sessionPreferencesSchema = z.strictObject({
  language: z.enum(["en", "pt-BR"]),
  timeZone: timeZonePreferenceSchema,
});

/**
 * Validates a partial presentation-preference update request.
 *
 * @remarks
 * At least one supported preference must be provided; omitted values remain
 * unchanged in the user-scoped preference store.
 *
 */
export const sessionPreferencesUpdateSchema = z
  .strictObject({
    language: z.enum(["en", "pt-BR"]).optional(),
    timeZone: timeZonePreferenceSchema.optional(),
  })
  .refine(
    (preferences) =>
      preferences.language !== undefined || preferences.timeZone !== undefined,
    { error: "At least one presentation preference must be updated." },
  );

/**
 * Validated authenticated user's presentation preferences.
 *
 * @remarks Language and timezone are always present after response parsing.
 *
 */
export type SessionPreferences = z.infer<typeof sessionPreferencesSchema>;

/**
 * Validated partial preference update accepted by the session API.
 *
 * @remarks At least one preference field is required in each request.
 *
 */
export type SessionPreferencesUpdate = z.infer<
  typeof sessionPreferencesUpdateSchema
>;

/**
 * Validates the authenticated session context for the active workspace.
 *
 * @remarks
 * Session identity and authorized workspace data are returned atomically.
 *
 */
export const currentSessionResponseSchema = z
  .strictObject({
    user: sessionUserSchema,
    activeWorkspace: sessionWorkspaceSchema,
    workspaces: z.array(sessionWorkspaceSchema),
    permissions: z
      .array(
        z
          .string()
          .min(MIN_REQUIRED_STRING_LENGTH)
          .max(SESSION_VALUE_LIMITS.permission),
      )
      .refine(
        (permissions) => new Set(permissions).size === permissions.length,
        { error: "Permissions must be unique." },
      ),
    preferences: sessionPreferencesSchema,
  })
  .refine(
    ({ activeWorkspace, workspaces }) => {
      const workspaceIds = workspaces.map((workspace) => workspace.id);
      const hasUniqueWorkspaceIds =
        new Set(workspaceIds).size === workspaceIds.length;
      const containsActiveWorkspace = workspaceIds.includes(activeWorkspace.id);
      return hasUniqueWorkspaceIds && containsActiveWorkspace;
    },
    { error: "Active workspace must appear once in the workspace list." },
  );

/**
 * Authenticated session context inferred from its runtime validator.
 *
 * @remarks
 * Application consumers use this type only after HTTP response validation.
 *
 */
export type CurrentSessionResponse = z.infer<
  typeof currentSessionResponseSchema
>;
