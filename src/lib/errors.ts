/**
 * Application error hierarchy.
 *
 * Two properties matter more than the class names:
 *
 *   `code`        — a stable, machine-readable identifier. The UI switches on
 *                   this, never on a message, so copy can be rewritten or
 *                   translated into Mongolian without breaking behaviour.
 *
 *   `isOperational` — whether the failure is an expected business condition
 *                   (invalid input, insufficient permission) or a genuine bug.
 *                   Operational errors are safe to show a user; everything else
 *                   is logged with a stack trace and reported as a generic
 *                   message, because internal detail is an information leak.
 */

export const ErrorCode = {
  VALIDATION: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
  EXTERNAL_SERVICE: "EXTERNAL_SERVICE_ERROR",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
  INTERNAL: "INTERNAL_ERROR",
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

/** Per-field messages, keyed by form field name — consumed by React Hook Form. */
export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  readonly code: ErrorCodeValue;
  readonly httpStatus: number;
  readonly isOperational: boolean;
  readonly fieldErrors?: FieldErrors;
  /** Narrows `Error.cause` — always the underlying throwable, when there is one. */
  override readonly cause?: unknown;

  constructor(
    message: string,
    options: {
      code?: ErrorCodeValue;
      httpStatus?: number;
      isOperational?: boolean;
      fieldErrors?: FieldErrors;
      cause?: unknown;
    } = {},
  ) {
    super(message);
    this.name = new.target.name;
    this.code = options.code ?? ErrorCode.INTERNAL;
    this.httpStatus = options.httpStatus ?? 500;
    this.isOperational = options.isOperational ?? true;
    this.fieldErrors = options.fieldErrors;
    this.cause = options.cause;

    Error.captureStackTrace?.(this, new.target);
  }
}

export class ValidationError extends AppError {
  constructor(message = "The submitted data is invalid.", fieldErrors?: FieldErrors) {
    super(message, { code: ErrorCode.VALIDATION, httpStatus: 422, fieldErrors });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "You must be signed in to do that.") {
    super(message, { code: ErrorCode.UNAUTHORIZED, httpStatus: 401 });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to do that.") {
    super(message, { code: ErrorCode.FORBIDDEN, httpStatus: 403 });
  }
}

export class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} was not found.`, { code: ErrorCode.NOT_FOUND, httpStatus: 404 });
  }
}

export class ConflictError extends AppError {
  constructor(message = "That action conflicts with the current state.") {
    super(message, { code: ErrorCode.CONFLICT, httpStatus: 409 });
  }
}

export class RateLimitError extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number, message = "Too many requests. Please slow down.") {
    super(message, { code: ErrorCode.RATE_LIMITED, httpStatus: 429 });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * A dependency we do not control failed: an AI provider, a marketplace adapter,
 * the FX feed. Always carries the upstream `cause` for the logs while showing
 * the user a message that does not name our vendors.
 */
export class ExternalServiceError extends AppError {
  readonly service: string;

  constructor(service: string, message = "An upstream service is unavailable.", cause?: unknown) {
    super(message, { code: ErrorCode.EXTERNAL_SERVICE, httpStatus: 502, cause });
    this.service = service;
  }
}

/**
 * Thrown by adapters whose interface exists but whose integration is not wired
 * — most marketplaces publish no official product-search API. This is a
 * deliberate, honest signal rather than fabricated data.
 */
export class NotImplementedError extends AppError {
  constructor(what: string) {
    super(`${what} is not implemented yet.`, {
      code: ErrorCode.NOT_IMPLEMENTED,
      httpStatus: 501,
    });
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Normalises anything thrown into an `AppError`. Unknown throwables become a
 * non-operational internal error so the caller never leaks a stack trace or a
 * database constraint name to the browser.
 */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;

  if (error instanceof Error) {
    return new AppError(error.message, {
      code: ErrorCode.INTERNAL,
      isOperational: false,
      cause: error,
    });
  }

  return new AppError("An unexpected error occurred.", {
    code: ErrorCode.INTERNAL,
    isOperational: false,
    cause: error,
  });
}

/** Message safe to render to an end user. */
export function toPublicMessage(error: AppError): string {
  return error.isOperational ? error.message : "Something went wrong. Please try again.";
}
