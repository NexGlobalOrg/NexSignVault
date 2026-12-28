export const ErrorCodes = {
  InvalidJson: "INVALID_JSON",
  ValidationFailed: "VALIDATION_FAILED",
  RequiredField: "REQUIRED_FIELD",
  InvalidEmail: "INVALID_EMAIL",
  MinLength: "MIN_LENGTH",
  MaxLength: "MAX_LENGTH",
  InvalidValue: "INVALID_VALUE",
  Unauthenticated: "UNAUTHENTICATED",
  PermissionDenied: "PERMISSION_DENIED",
  ResourceNotFound: "RESOURCE_NOT_FOUND",
  DocumentNotFound: "DOCUMENT_NOT_FOUND",
  TemplateNotFound: "TEMPLATE_NOT_FOUND",
  ContactNotFound: "CONTACT_NOT_FOUND",
  EnvelopeNotFound: "ENVELOPE_NOT_FOUND",
  WorkspaceNotFound: "WORKSPACE_NOT_FOUND",
  ResourceConflict: "RESOURCE_CONFLICT",
  DocumentAlreadyCompleted: "DOCUMENT_ALREADY_COMPLETED",
  DocumentImmutable: "DOCUMENT_IMMUTABLE",
  EnvelopeAlreadySent: "ENVELOPE_ALREADY_SENT",
  InvalidEnvelopeTransition: "INVALID_ENVELOPE_TRANSITION",
  SignatureAlreadyCompleted: "SIGNATURE_ALREADY_COMPLETED",
  WorkspaceAccessDenied: "WORKSPACE_ACCESS_DENIED",
  TemplateNotPublished: "TEMPLATE_NOT_PUBLISHED",
  EnvelopeExpired: "ENVELOPE_EXPIRED",
  SigningSessionExpired: "SIGNING_SESSION_EXPIRED",
  RateLimitExceeded: "RATE_LIMIT_EXCEEDED",
  ServiceUnavailable: "SERVICE_UNAVAILABLE",
  WorkflowExecutionFailed: "WORKFLOW_EXECUTION_FAILED",
  WebhookDeliveryFailed: "WEBHOOK_DELIVERY_FAILED",
  InternalServerError: "INTERNAL_SERVER_ERROR",
} as const;

export type ErrorCode =
  (typeof ErrorCodes)[keyof typeof ErrorCodes];

export interface ErrorCodeDefinition {
  readonly httpStatus: number;
  readonly title: string;
  readonly description: string;
  readonly params: Readonly<Record<string, "number" | "string">>;
}

export const errorCodeCatalog = {
  [ErrorCodes.InvalidJson]: {
    httpStatus: 400,
    title: "Invalid JSON",
    description: "The request body is not valid JSON.",
    params: {},
  },
  [ErrorCodes.ValidationFailed]: {
    httpStatus: 422,
    title: "Validation failed",
    description: "One or more request fields failed validation.",
    params: {},
  },
  [ErrorCodes.RequiredField]: {
    httpStatus: 422,
    title: "Required field",
    description: "A required field is missing or empty.",
    params: {},
  },
  [ErrorCodes.InvalidEmail]: {
    httpStatus: 422,
    title: "Invalid email",
    description: "An email address is invalid.",
    params: {},
  },
  [ErrorCodes.MinLength]: {
    httpStatus: 422,
    title: "Minimum length not met",
    description: "A field is shorter than its minimum length.",
    params: {
      min: "number",
    },
  },
  [ErrorCodes.MaxLength]: {
    httpStatus: 422,
    title: "Maximum length exceeded",
    description: "A field is longer than its maximum length.",
    params: {
      max: "number",
    },
  },
  [ErrorCodes.InvalidValue]: {
    httpStatus: 422,
    title: "Invalid value",
    description: "A field value is invalid.",
    params: {},
  },
  [ErrorCodes.Unauthenticated]: {
    httpStatus: 401,
    title: "Authentication required",
    description: "Authentication is required.",
    params: {},
  },
  [ErrorCodes.PermissionDenied]: {
    httpStatus: 403,
    title: "Permission denied",
    description: "The caller is not allowed to perform this operation.",
    params: {},
  },
  [ErrorCodes.ResourceNotFound]: {
    httpStatus: 404,
    title: "Resource not found",
    description: "The requested resource does not exist.",
    params: {},
  },
  [ErrorCodes.DocumentNotFound]: {
    httpStatus: 404,
    title: "Document not found",
    description: "The requested document does not exist.",
    params: {},
  },
  [ErrorCodes.TemplateNotFound]: {
    httpStatus: 404,
    title: "Template not found",
    description: "The requested template does not exist.",
    params: {},
  },
  [ErrorCodes.ContactNotFound]: {
    httpStatus: 404,
    title: "Contact not found",
    description: "The requested contact does not exist.",
    params: {},
  },
  [ErrorCodes.EnvelopeNotFound]: {
    httpStatus: 404,
    title: "Envelope not found",
    description: "The requested envelope does not exist.",
    params: {},
  },
  [ErrorCodes.WorkspaceNotFound]: {
    httpStatus: 404,
    title: "Workspace not found",
    description: "The requested workspace does not exist.",
    params: {},
  },
  [ErrorCodes.ResourceConflict]: {
    httpStatus: 409,
    title: "Resource conflict",
    description: "The operation conflicts with the current resource state.",
    params: {},
  },
  [ErrorCodes.DocumentAlreadyCompleted]: {
    httpStatus: 409,
    title: "Document already completed",
    description: "The document has already been completed.",
    params: {},
  },
  [ErrorCodes.DocumentImmutable]: {
    httpStatus: 409,
    title: "Document is immutable",
    description: "The document can no longer be changed.",
    params: {},
  },
  [ErrorCodes.EnvelopeAlreadySent]: {
    httpStatus: 409,
    title: "Envelope already sent",
    description: "The envelope has already been sent.",
    params: {},
  },
  [ErrorCodes.InvalidEnvelopeTransition]: {
    httpStatus: 409,
    title: "Invalid envelope transition",
    description: "The envelope cannot transition to the requested state.",
    params: {},
  },
  [ErrorCodes.SignatureAlreadyCompleted]: {
    httpStatus: 409,
    title: "Signature already completed",
    description: "The signature has already been completed.",
    params: {},
  },
  [ErrorCodes.WorkspaceAccessDenied]: {
    httpStatus: 403,
    title: "Workspace access denied",
    description: "The caller cannot access this workspace.",
    params: {},
  },
  [ErrorCodes.TemplateNotPublished]: {
    httpStatus: 409,
    title: "Template not published",
    description: "The template is not published.",
    params: {},
  },
  [ErrorCodes.EnvelopeExpired]: {
    httpStatus: 410,
    title: "Envelope expired",
    description: "The envelope has expired.",
    params: {},
  },
  [ErrorCodes.SigningSessionExpired]: {
    httpStatus: 410,
    title: "Signing session expired",
    description: "The signing session has expired.",
    params: {},
  },
  [ErrorCodes.RateLimitExceeded]: {
    httpStatus: 429,
    title: "Rate limit exceeded",
    description: "The request rate limit has been exceeded.",
    params: {},
  },
  [ErrorCodes.ServiceUnavailable]: {
    httpStatus: 503,
    title: "Service unavailable",
    description: "The service is temporarily unavailable.",
    params: {},
  },
  [ErrorCodes.WorkflowExecutionFailed]: {
    httpStatus: 500,
    title: "Workflow execution failed",
    description: "The workflow execution failed.",
    params: {},
  },
  [ErrorCodes.WebhookDeliveryFailed]: {
    httpStatus: 502,
    title: "Webhook delivery failed",
    description: "The webhook delivery failed.",
    params: {},
  },
  [ErrorCodes.InternalServerError]: {
    httpStatus: 500,
    title: "Internal server error",
    description: "An unexpected server error occurred.",
    params: {},
  },
} as const satisfies Record<ErrorCode, ErrorCodeDefinition>;

export type ErrorCodeParameters<Code extends ErrorCode> = {
  readonly [Parameter in keyof (typeof errorCodeCatalog)[Code]["params"]]:
    (typeof errorCodeCatalog)[Code]["params"][Parameter] extends "number"
      ? number
      : string;
};
