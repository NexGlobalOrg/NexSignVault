export interface paths {
    "/envelopes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create an envelope draft
         * Validates the requested title and recipient address, then returns the newly created draft. The operation does not send the envelope for signature.
         */
        post: operations["createEnvelope"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/envelopes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List workspace envelopes
         * Returns matching envelopes in the selected workspace, ordered by the requested field and divided into one-based pages.
         */
        get: operations["listEnvelopes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/envelopes/{envelopeId}/send": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send an envelope
         * Transitions a workspace-owned draft to `awaiting_signature`. Only drafts can be sent; records in another lifecycle state are rejected.
         */
        post: operations["sendEnvelope"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/envelopes/{envelopeId}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cancel an envelope
         * Transitions a workspace-owned envelope to `cancelled`. Completed, draft, cancelled, and expired envelopes cannot be cancelled.
         */
        post: operations["cancelEnvelope"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/documents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List workspace documents
         * Returns filtered, sorted and paginated document metadata for one workspace.
         */
        get: operations["listDocuments"];
        put?: never;
        /**
         * Upload a workspace PDF
         * Stores one PDF and returns its metadata. Files must be at most 10485760 bytes, use the application/pdf media type and begin with the PDF header. Header validation is not a full PDF or security inspection.
         */
        post: operations["uploadDocument"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/documents/{documentId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete a workspace document
         * Permanently removes the selected document and its stored PDF content from the specified workspace. The mock implementation does not provide production authentication or authorization.
         */
        delete: operations["deleteDocument"];
        options?: never;
        head?: never;
        /**
         * Rename a workspace document
         * Changes only the document name while preserving its identifier, creation timestamp and original PDF bytes. The mock implementation does not provide production authentication or authorization.
         */
        patch: operations["renameDocument"];
        trace?: never;
    };
    "/v1/documents/{documentId}/copies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Duplicate a workspace document
         * Creates a document with a new identifier and creation timestamp while retaining the source name and original PDF bytes. Each successful request creates a distinct copy. The mock implementation does not provide production authentication or authorization.
         */
        post: operations["duplicateDocument"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/documents/{documentId}/content": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Download a workspace document
         * Returns the original stored PDF bytes without generating replacement content.
         */
        get: operations["downloadDocument"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/templates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List workspace templates
         * Returns workspace templates matched by search text and lifecycle status.
         */
        get: operations["listTemplates"];
        put?: never;
        /**
         * Create a workspace template
         * Creates a draft template owned by the selected workspace.
         */
        post: operations["createTemplate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/templates/{templateId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update a workspace template
         * Changes supplied template fields or lifecycle status.
         */
        patch: operations["updateTemplate"];
        trace?: never;
    };
    "/v1/templates/{templateId}/copies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create an independent copy of a workspace template
         * Copies template content and metadata into a distinct draft record.
         */
        post: operations["duplicateTemplate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/contacts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List workspace contacts
         * Returns workspace contacts matched by server search, lifecycle status, sorting and one-based pagination.
         */
        get: operations["listContacts"];
        put?: never;
        /**
         * Create a workspace contact
         * Creates an active contact owned by the selected workspace.
         */
        post: operations["createContact"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/contacts/{contactId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update or archive a workspace contact
         * Changes supplied contact fields or lifecycle status.
         */
        patch: operations["updateContact"];
        trace?: never;
    };
    "/v1/contacts/{contactId}/copies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create an independent copy of a workspace contact
         * Copies contact identity and metadata into a distinct active record.
         */
        post: operations["duplicateContact"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search workspace envelopes
         * Matches the query against envelope identifiers, titles, and recipient email addresses, then returns a bounded ranked result set.
         */
        get: operations["searchWorkspaceEnvelopes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get current session context
         * Returns the authenticated user, workspace memberships, preferences, and permissions for the explicitly selected workspace. The API must verify that the authenticated principal can access the workspace.
         */
        get: operations["getCurrentSession"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update current-session preferences
         * Updates presentation preferences for the authenticated principal in the selected workspace and returns the updated session context.
         */
        patch: operations["updateSessionPreferences"];
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * Workspace template metadata and lifecycle status.
         */
        Template: {
            /**
             * Stable identifier assigned to this workspace template.
             */
            id: string;
            /**
             * User-visible name of the reusable template.
             */
            name: string;
            /**
             * Optional explanatory text attached to the template.
             */
            description: string;
            /**
             * Lifecycle state controlling whether the template is reusable.
             */
            status: "draft" | "published" | "archived";
            /**
             * Timestamp when the template was created. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            createdAt: components["schemas"]["UtcTimestamp"];
            /**
             * Timestamp when the template was last changed. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            updatedAt: components["schemas"]["UtcTimestamp"];
        };
        /**
         * Matching workspace templates.
         */
        TemplateCollection: {
            /**
             * Template records matching the current workspace query.
             */
            items: components["schemas"]["Template"][];
        };
        /**
         * Fields used to create a workspace template.
         */
        CreateTemplateRequest: {
            /**
             * Required user-visible template name.
             */
            name: string;
            /**
             * Optional explanatory text for the template.
             * @default
             */
            description: string;
        };
        /**
         * Template fields changed by one workspace update.
         */
        UpdateTemplateRequest: {
            /**
             * Replacement template name when the field is supplied.
             */
            name?: string;
            /**
             * Replacement template description when the field is supplied.
             */
            description?: string;
            /**
             * Replacement lifecycle state for the template.
             */
            status?: "draft" | "published" | "archived";
        };
        /**
         * Workspace contact identity and lifecycle status.
         */
        Contact: {
            /**
             * Stable identifier assigned to this workspace contact.
             */
            id: string;
            /**
             * User-visible name of the contact.
             */
            name: string;
            /**
             * Email address used for envelope recipient interactions.
             */
            email: string;
            /**
             * Optional organization associated with the contact.
             */
            company: string;
            /**
             * Lifecycle state of the workspace contact.
             */
            status: "active" | "archived";
            /**
             * Timestamp when the contact was created. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            createdAt: components["schemas"]["UtcTimestamp"];
            /**
             * Timestamp when the contact was last changed. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            updatedAt: components["schemas"]["UtcTimestamp"];
        };
        /**
         * Paginated workspace contact page, matching-item totals and page boundaries.
         */
        ContactCollection: {
            /**
             * Contact records included in the requested page after filtering and sorting.
             */
            items: components["schemas"]["Contact"][];
            /**
             * One-based page number actually returned; it is bounded by the available page count.
             */
            page: number;
            /**
             * Requested number of contacts per page.
             */
            pageSize: number;
            /**
             * Number of contacts matching the filters before pagination.
             */
            totalItems: number;
            /**
             * Number of pages required to contain all matching contacts at the requested page size.
             */
            totalPages: number;
        };
        /**
         * Fields used to create a workspace contact.
         */
        CreateContactRequest: {
            /**
             * Required user-visible contact name.
             */
            name: string;
            /**
             * Required email address for the contact.
             */
            email: string;
            /**
             * Optional organization associated with the contact.
             * @default
             */
            company: string;
        };
        /**
         * Contact fields changed by one workspace update.
         */
        UpdateContactRequest: {
            /**
             * Replacement contact name when the field is supplied.
             */
            name?: string;
            /**
             * Replacement email address when the field is supplied.
             */
            email?: string;
            /**
             * Replacement organization text when the field is supplied.
             */
            company?: string;
            /**
             * Replacement contact lifecycle state.
             */
            status?: "active" | "archived";
        };
        /**
         * Replacement display name for a stored workspace document.
         */
        RenameDocumentRequest: {
            /**
             * New document display name. It must contain 1 to 255 UTF-16 code units and at least one non-whitespace character; it is stored unchanged. A supplementary Unicode character occupies two units.
             */
            name: string;
        };
        /**
         * Metadata identifying an uploaded PDF in one workspace.
         */
        DocumentMetadata: {
            /**
             * Stable identifier used to retrieve the stored document content.
             */
            id: string;
            /**
             * Original filename supplied with the uploaded PDF, between 1 and 255 characters.
             */
            name: string;
            /**
             * Media type assigned to this stored PDF document.
             */
            contentType: "application/pdf";
            /**
             * Number of original PDF bytes retained for this document.
             */
            size: number;
            /**
             * Time the document was stored, expressed as an RFC 3339 date-time. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            createdAt: components["schemas"]["UtcTimestamp"];
        };
        /**
         * Paginated document metadata available in the selected workspace.
         */
        DocumentCollection: {
            /**
             * Workspace documents matching the query for the current page, with no file content embedded.
             */
            items: components["schemas"]["DocumentMetadata"][];
            /**
             * One-based page number actually returned; it is bounded by the available page count.
             */
            page: number;
            /**
             * Requested number of document records per page.
             */
            pageSize: number;
            /**
             * Number of document records matching the query before pagination.
             */
            totalItems: number;
            /**
             * Number of pages required to contain all matching documents at the requested page size.
             */
            totalPages: number;
        };
        /**
         * Fields required to create an unsent envelope draft.
         */
        CreateEnvelopeRequest: {
            /**
             * Human-readable document title. Surrounding whitespace is trimmed before enforcing the 3-to-120 character limit, and at least one non-whitespace character is required.
             */
            title: string;
            /**
             * Email address of the person who will receive the draft. It must satisfy the API email format and contain between 1 and 254 characters.
             */
            recipientEmail: string;
        };
        /**
         * Complete envelope representation returned after draft creation.
         */
        Envelope: {
            /**
             * Stable envelope identifier in the `NX-YYYY-NNN` format.
             */
            id: string;
            /**
             * Human-readable title stored for this envelope.
             */
            title: string;
            /**
             * Email address of the person associated with this envelope.
             */
            recipientEmail: string;
            /**
             * Newly created envelopes are returned as drafts and are not yet sent for signature.
             */
            status: "draft";
            /**
             * Time the envelope draft was created, expressed as an RFC 3339 date-time. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            createdAt: components["schemas"]["UtcTimestamp"];
        };
        /**
         * Envelope fields shown in collection and search results.
         */
        EnvelopeListItem: {
            /**
             * Stable envelope identifier in the `NX-YYYY-NNN` format.
             */
            id: string;
            /**
             * Display title stored for this envelope, between 1 and 120 characters.
             */
            title: string;
            /**
             * Recipient email address associated with the envelope, limited to 254 characters.
             */
            recipientEmail: string;
            /**
             * Current business state of the envelope.
             */
            status: components["schemas"]["EnvelopeStatus"];
            /**
             * Time the envelope was created, expressed as an RFC 3339 date-time. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            createdAt: components["schemas"]["UtcTimestamp"];
            /**
             * Time the envelope was most recently updated, expressed as an RFC 3339 date-time. The API representation is canonical UTC RFC 3339 and ends with `Z`.
             */
            updatedAt: components["schemas"]["UtcTimestamp"];
        };
        /**
         * Business lifecycle state of an envelope. `awaiting_signature` is waiting for a recipient, `cancelled` was stopped before completion, `completed` has finished signing, `draft` has not been sent, `expired` exceeded its signing deadline, `expiring_soon` is approaching its deadline, and `in_review` is awaiting an internal review step.
         */
        EnvelopeStatus: "awaiting_signature" | "cancelled" | "completed" | "draft" | "expired" | "expiring_soon" | "in_review";
        /**
         * Workspace envelope page, matching-item totals, and workspace-wide status summary.
         */
        EnvelopeCollection: {
            /**
             * Envelopes included in the requested page after filtering and sorting.
             */
            items: components["schemas"]["EnvelopeListItem"][];
            /**
             * One-based page number actually returned; it is bounded by the available page count.
             */
            page: number;
            /**
             * Requested number of envelopes per page.
             */
            pageSize: number;
            /**
             * Number of envelopes matching the filters before pagination.
             */
            totalItems: number;
            /**
             * Number of pages required to contain all matching envelopes at the requested page size.
             */
            totalPages: number;
            /**
             * Counts for every envelope in the workspace, independent of the current list filters.
             */
            summary: {
                /**
                 * Total number of envelopes in the workspace.
                 */
                total: number;
                /**
                 * Workspace envelopes awaiting signature, in review, or expiring soon.
                 */
                inProgress: number;
                /**
                 * Workspace envelopes whose signing process is complete.
                 */
                completed: number;
                /**
                 * Workspace envelopes not yet sent for signature.
                 */
                draft: number;
            };
        };
        /**
         * Ranked envelope matches and continuation metadata for a workspace search.
         */
        GlobalSearchResponse: {
            /**
             * Highest-ranked matching envelopes up to the requested result limit.
             */
            items: components["schemas"]["EnvelopeListItem"][];
            /**
             * Total number of matching envelopes before applying the result limit.
             */
            total: number;
            /**
             * Whether additional matches exist beyond the items included in this response.
             */
            hasMore: boolean;
        };
        /**
         * Absolute instant represented as RFC 3339 / ISO 8601 UTC. All API and persisted absolute timestamps MUST use the UTC designator `Z`; numeric offsets and timezone-less date-times are not accepted. Date-only values use a separate calendar-date schema and are never timezone converted.
         */
        UtcTimestamp: string;
        /**
         * Date-only Gregorian calendar value in ISO 8601 `YYYY-MM-DD` form. It is not an instant, has no timezone, and must not be shifted by timezone conversion.
         */
        CalendarDate: string;
        /**
         * Named IANA timezone validated against the server's timezone database. Fixed UTC offsets are not valid timezone identifiers.
         */
        IanaTimeZoneIdentifier: string;
        /**
         * User preference for resolving local date and time presentation.
         */
        TimeZonePreference: {
            /**
             * Follow the current browser's validated IANA timezone.
             */
            mode: "automatic";
        } | {
            /**
             * Use the explicitly selected IANA timezone.
             */
            mode: "manual";
            zone: components["schemas"]["IanaTimeZoneIdentifier"];
        };
        /**
         * Partial presentation preferences updated for the authenticated user.
         */
        SessionPreferencesUpdate: {
            /**
             * Preferred BCP 47 language tag.
             */
            language?: "en" | "pt-BR";
            /**
             * Automatic browser-based or manually selected IANA timezone preference.
             */
            timeZone?: components["schemas"]["TimeZonePreference"];
        } | unknown | unknown;
        /**
         * Authenticated user and selected workspace context.
         */
        CurrentSessionResponse: {
            /**
             * Authenticated user identity displayed by the application shell.
             */
            user: components["schemas"]["SessionUser"];
            /**
             * Workspace selected for this session context.
             */
            activeWorkspace: components["schemas"]["SessionWorkspace"];
            /**
             * Workspaces accessible to the authenticated user.
             */
            workspaces: components["schemas"]["SessionWorkspace"][];
            /**
             * Permissions granted to the user in the active workspace.
             */
            permissions: string[];
            /**
             * Language and presentation preferences for the session.
             */
            preferences: components["schemas"]["SessionPreferences"];
        };
        /**
         * Authenticated user identity displayed by the application shell.
         */
        SessionUser: {
            /**
             * Stable authenticated user identifier.
             */
            id: string;
            /**
             * User's given name.
             */
            firstName: string;
            /**
             * User's family name.
             */
            lastName: string;
            /**
             * Full name displayed by the application shell.
             */
            displayName: string;
            /**
             * User's primary email address.
             */
            email: string;
            /**
             * Short fallback avatar text.
             */
            initials: string;
            /**
             * Optional absolute URL for the user's avatar.
             */
            avatarUrl?: string;
        };
        /**
         * Workspace the authenticated user can access.
         */
        SessionWorkspace: {
            /**
             * Stable workspace identifier.
             */
            id: string;
            /**
             * User-visible workspace name.
             */
            name: string;
            /**
             * Short fallback workspace avatar text.
             */
            initials: string;
            /**
             * Organization associated with the workspace.
             */
            organizationName: string;
            /**
             * User's role within the workspace.
             */
            role: "owner" | "admin" | "member" | "viewer";
            /**
             * Workspace subscription tier.
             */
            plan: "free" | "business" | "enterprise";
        };
        /**
         * Authenticated user preferences used by the application shell.
         */
        SessionPreferences: {
            /**
             * Preferred BCP 47 language tag.
             */
            language: "en" | "pt-BR";
            /**
             * User-scoped automatic or manual timezone preference.
             */
            timeZone: components["schemas"]["TimeZonePreference"];
        };
        /**
         * Machine-readable error envelope following the Problem Details format, extended with a NexSignVault error code and optional validation details.
         */
        ProblemDetails: {
            /**
             * URI identifying the problem type; use the standard about:blank value when no specific type is defined.
             */
            type: string;
            /**
             * Short, human-readable summary of the problem type.
             */
            title: string;
            /**
             * HTTP status code associated with this problem response.
             */
            status: number;
            /**
             * Stable NexSignVault code that clients can use to classify this failure.
             */
            errorCode: components["schemas"]["ErrorCode"];
            /**
             * Optional human-readable explanation specific to this occurrence.
             */
            detail?: string;
            /**
             * Optional URI identifying this particular problem occurrence.
             */
            instance?: string;
            /**
             * Optional server trace identifier for correlating this failure with operational logs.
             */
            traceId?: string;
            /**
             * Field-level validation failures included when request data is invalid.
             */
            errors?: components["schemas"]["ValidationProblem"][];
        };
        /**
         * One field-specific validation failure within a ProblemDetails response.
         */
        ValidationProblem: {
            /**
             * Path to the invalid field, using dots between object properties and bracket notation for array indexes.
             */
            field: string;
            /**
             * Stable validation code describing why this field was rejected.
             */
            errorCode: components["schemas"]["ErrorCode"];
            /**
             * Optional scalar values that explain validation limits, such as the minimum or maximum accepted value.
             */
            params?: {
                [key: string]: string | number;
            };
        };
        /**
         * Stable machine-readable codes for parsing, validation, authorization, resource state, rate limiting, and server failures. Each value names a specific failure category; clients should branch on the code rather than localized error text.
         */
        ErrorCode: "INVALID_JSON" | "VALIDATION_FAILED" | "REQUIRED_FIELD" | "INVALID_EMAIL" | "MIN_LENGTH" | "MAX_LENGTH" | "INVALID_VALUE" | "UNAUTHENTICATED" | "PERMISSION_DENIED" | "RESOURCE_NOT_FOUND" | "DOCUMENT_NOT_FOUND" | "TEMPLATE_NOT_FOUND" | "CONTACT_NOT_FOUND" | "ENVELOPE_NOT_FOUND" | "WORKSPACE_NOT_FOUND" | "RESOURCE_CONFLICT" | "DOCUMENT_ALREADY_COMPLETED" | "DOCUMENT_IMMUTABLE" | "ENVELOPE_ALREADY_SENT" | "INVALID_ENVELOPE_TRANSITION" | "SIGNATURE_ALREADY_COMPLETED" | "WORKSPACE_ACCESS_DENIED" | "TEMPLATE_NOT_PUBLISHED" | "ENVELOPE_EXPIRED" | "SIGNING_SESSION_EXPIRED" | "RATE_LIMIT_EXCEEDED" | "SERVICE_UNAVAILABLE" | "WORKFLOW_EXECUTION_FAILED" | "WEBHOOK_DELIVERY_FAILED" | "INTERNAL_SERVER_ERROR";
    };
    responses: never;
    parameters: {
        /**
         * Identifier of the workspace that owns the requested envelope.
         */
        WorkspaceHeader: string;
        /**
         * Stable identifier of the envelope whose lifecycle is changing.
         */
        EnvelopeId: string;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    createEnvelope: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Recipient and title information for the new draft.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateEnvelopeRequest"];
            };
        };
        responses: {
            /**
             * The validated envelope draft created from this request.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Envelope"];
                };
            };
            /**
             * The request body could not be parsed as JSON.
             */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The supplied workspace identifier is malformed or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * A syntactically valid request contains fields that violate the envelope constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The envelope draft could not be persisted.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    listEnvelopes: {
        parameters: {
            query?: {
                /**
                 * Optional case-insensitive search across envelope identifiers, titles, and recipient email addresses. At most 120 characters are accepted.
                 */
                search?: string;
                /**
                 * Repeat this parameter to include multiple envelope lifecycle statuses. `all` disables status filtering and must appear alone; `in_progress` includes awaiting-signature, in-review, and expiring-soon envelopes and must also appear alone. When omitted, the filter defaults to `all`.
                 */
                status?: ("all" | "in_progress" | "awaiting_signature" | "cancelled" | "in_review" | "completed" | "draft" | "expired" | "expiring_soon")[];
                /**
                 * One-based page number; defaults to 1. Values below 1 or above the JavaScript safe-integer limit are rejected.
                 */
                page?: number;
                /**
                 * Number of matching envelopes requested per page; defaults to 25 and must be between 1 and 100.
                 */
                pageSize?: number;
                /**
                 * Field used to order matching envelopes before pagination; accepts `updatedAt` or `title` and defaults to `updatedAt`.
                 */
                sortBy?: "updatedAt" | "title";
                /**
                 * Direction applied to the selected sort field; accepts `asc` or `desc` and defaults to `desc`.
                 */
                sortOrder?: "asc" | "desc";
            };
            header: {
                /**
                 * Identifier of the workspace whose envelopes are requested. Production APIs must verify that the authenticated principal can access this workspace. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Matching workspace envelopes and pagination totals.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EnvelopeCollection"];
                };
            };
            /**
             * The workspace identifier is absent or the caller cannot access that workspace.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * A list filter, page, page size, or sort value violates the accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * An unexpected server failure prevented retrieval of the envelope collection.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    sendEnvelope: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the envelope.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the envelope to send.
                 */
                envelopeId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * The envelope after it entered the awaiting-signature state.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Envelope"];
                };
            };
            /**
             * The workspace is inaccessible or the envelope cannot be accessed.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The envelope does not exist in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The envelope is already sent or cannot transition to awaiting signature.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    cancelEnvelope: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the envelope.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the envelope to cancel.
                 */
                envelopeId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * The envelope after it entered the cancelled state.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Envelope"];
                };
            };
            /**
             * The workspace is inaccessible or the envelope cannot be accessed.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The envelope does not exist in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The envelope cannot transition to cancelled.
             */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    listDocuments: {
        parameters: {
            query?: {
                /**
                 * Optional case-insensitive filename search.
                 */
                search?: string;
                /**
                 * Optional stored-size range filter; an empty value includes every documented size.
                 */
                sizeRange?: "" | "small" | "medium" | "large";
                /**
                 * One-based page number; defaults to 1 and is limited to 1000.
                 */
                page?: number;
                /**
                 * Number of document records requested per page; defaults to 25 and must be between 1 and 100.
                 */
                pageSize?: number;
                /**
                 * Field used to order matching documents before pagination.
                 */
                sortBy?: "name" | "createdAt" | "size";
                /**
                 * Direction applied to the selected document sort field.
                 */
                sortOrder?: "asc" | "desc";
            };
            header: {
                /**
                 * Workspace whose document metadata is requested. Production APIs must verify access for the authenticated principal. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Metadata for documents in the selected workspace.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentCollection"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * A document search, size range, pagination, or sort value violates the accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * Document metadata could not be retrieved from storage.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    uploadDocument: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Workspace that will own the uploaded document. Production APIs must verify access for the authenticated principal. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path?: never;
            cookie?: never;
        };
        /**
         * Multipart form containing one PDF file and its original filename.
         */
        requestBody: {
            content: {
                "multipart/form-data": {
                    /**
                     * PDF bytes and original filename submitted as a multipart file part.
                     */
                    file: string;
                };
            };
        };
        responses: {
            /**
             * Metadata for the newly stored document.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentMetadata"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The submitted file or multipart form violates document constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The document could not be persisted in workspace storage.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    deleteDocument: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Workspace owning the requested document. Production APIs must verify access for the authenticated principal. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the document that will be removed.
                 */
                documentId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * The document and its content were removed.
             */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * No document with this identifier exists in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The document could not be removed from workspace storage.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    renameDocument: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Workspace owning the requested document. Production APIs must verify access for the authenticated principal. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the document whose name will change.
                 */
                documentId: string;
            };
            cookie?: never;
        };
        /**
         * Replacement display name for the selected document.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["RenameDocumentRequest"];
            };
        };
        responses: {
            /**
             * Updated document metadata after the name change commits.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentMetadata"];
                };
            };
            /**
             * The request body is not valid JSON.
             */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * No document with this identifier exists in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The replacement name violates document constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The document name could not be persisted in workspace storage.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    duplicateDocument: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Workspace owning the source and copied documents. Production APIs must verify access for the authenticated principal. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the source document to copy.
                 */
                documentId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Metadata for the independently persisted copy.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentMetadata"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * No source document with this identifier exists in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The source could not be read or the copy could not be persisted.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    downloadDocument: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Workspace owning the requested document. Production APIs must verify access for the authenticated principal. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the document whose content is requested.
                 */
                documentId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Original PDF bytes stored for the selected document.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/pdf": string;
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * No document with this identifier exists in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The stored document content could not be retrieved.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    listTemplates: {
        parameters: {
            query?: {
                /**
                 * Case-insensitive text matched against template names and descriptions.
                 */
                search?: string;
                /**
                 * Lifecycle status used to filter the template collection.
                 */
                status?: "all" | "draft" | "published" | "archived";
            };
            header: {
                /**
                 * Identifier of the workspace that owns the templates.
                 */
                "X-Workspace-Id": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Matching workspace templates.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TemplateCollection"];
                };
            };
            /**
             * The workspace header is missing or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * Template search or status query values violate the accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    createTemplate: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Template fields submitted for creation.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateTemplateRequest"];
            };
        };
        responses: {
            /**
             * The created template.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Template"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The template request violates accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    updateTemplate: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the template.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the template to update.
                 */
                templateId: string;
            };
            cookie?: never;
        };
        /**
         * Template fields changed by this operation.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateTemplateRequest"];
            };
        };
        responses: {
            /**
             * The updated template.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Template"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The template does not exist in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    duplicateTemplate: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the source template.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the source template.
                 */
                templateId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * A distinct copy of the source template.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Template"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The source template does not exist in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    listContacts: {
        parameters: {
            query?: {
                /**
                 * Optional case-insensitive text matched against contact names, email addresses, and companies. At most 120 characters are accepted.
                 */
                search?: string;
                /**
                 * Lifecycle status used to filter the contact collection; `all` disables status filtering.
                 */
                status?: "all" | "active" | "archived";
                /**
                 * One-based page number; defaults to 1. Values below 1 or above the JavaScript safe-integer limit are rejected.
                 */
                page?: number;
                /**
                 * Number of matching contacts requested per page; defaults to 25 and must be between 1 and 100.
                 */
                pageSize?: number;
                /**
                 * Field used to order matching contacts before pagination; defaults to updatedAt.
                 */
                sortBy?: "name" | "email" | "company" | "updatedAt" | "createdAt";
                /**
                 * Direction applied to the selected sort field; accepts `asc` or `desc` and defaults to `desc`.
                 */
                sortOrder?: "asc" | "desc";
            };
            header: {
                /**
                 * Identifier of the workspace that owns the contacts.
                 */
                "X-Workspace-Id": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Matching workspace contacts and pagination totals.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactCollection"];
                };
            };
            /**
             * The workspace identifier is absent or the caller cannot access that workspace.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * A list filter, page, page size, or sort value violates the accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * An unexpected server failure prevented retrieval of the contact collection.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    createContact: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Contact identity fields submitted for creation.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateContactRequest"];
            };
        };
        responses: {
            /**
             * The created contact.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Contact"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The contact request violates accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    updateContact: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the contact.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the contact to update.
                 */
                contactId: string;
            };
            cookie?: never;
        };
        /**
         * Contact fields changed by this operation.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateContactRequest"];
            };
        };
        responses: {
            /**
             * The updated contact.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Contact"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The contact does not exist in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The contact update violates accepted constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    duplicateContact: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the source contact.
                 */
                "X-Workspace-Id": string;
            };
            path: {
                /**
                 * Stable identifier of the source contact.
                 */
                contactId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * A distinct copy of the source contact.
             */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Contact"];
                };
            };
            /**
             * The workspace identifier is absent or inaccessible.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The source contact does not exist in the selected workspace.
             */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    searchWorkspaceEnvelopes: {
        parameters: {
            query: {
                /**
                 * Search text matched case-insensitively against envelope identifiers, titles, and recipient email addresses. It must contain between 2 and 120 characters.
                 */
                q: string;
                /**
                 * Maximum number of ranked matches included in this response; defaults to 10 and must be between 1 and 20.
                 */
                limit?: number;
            };
            header: {
                /**
                 * Identifier of the workspace to search. Production APIs must verify that the authenticated principal can access this workspace. The value must contain 1 to 128 characters and at least one non-whitespace character.
                 */
                "X-Workspace-Id": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * Ranked envelope matches and the total-match continuation indicator.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GlobalSearchResponse"];
                };
            };
            /**
             * The workspace identifier is absent or the caller cannot access that workspace.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The query text or requested result limit violates the search constraints.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * An unexpected server failure prevented the workspace search from completing.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    getCurrentSession: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the requested envelope.
                 */
                "X-Workspace-Id": components["parameters"]["WorkspaceHeader"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /**
             * The authenticated session context for the selected workspace.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CurrentSessionResponse"];
                };
            };
            /**
             * The caller cannot access the selected workspace.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * An unexpected server failure prevented the session context from loading.
             */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
    updateSessionPreferences: {
        parameters: {
            query?: never;
            header: {
                /**
                 * Identifier of the workspace that owns the requested envelope.
                 */
                "X-Workspace-Id": components["parameters"]["WorkspaceHeader"];
            };
            path?: never;
            cookie?: never;
        };
        /**
         * Presentation preferences to update for the active workspace session.
         */
        requestBody: {
            content: {
                "application/json": components["schemas"]["SessionPreferencesUpdate"];
            };
        };
        responses: {
            /**
             * The validated session context after preference updates.
             */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CurrentSessionResponse"];
                };
            };
            /**
             * The caller cannot access the selected workspace.
             */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
            /**
             * The preference payload is invalid.
             */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ProblemDetails"];
                };
            };
        };
    };
}
