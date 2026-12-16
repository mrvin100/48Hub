/**
 * Error codes returned by Server Actions and route handlers. They follow the
 * codes 48ID returns in its ProblemDetail responses, so the front end can
 * handle both the same way.
 */
export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES] | string

export type FieldErrors = Record<string, string[]>

/**
 * An error a module throws on purpose. Its code and message reach the caller;
 * any other error is logged and reported as INTERNAL_ERROR without details.
 */
export class AppError extends Error {
  readonly code: ErrorCode
  readonly fieldErrors?: FieldErrors

  constructor(code: ErrorCode, message: string, fieldErrors?: FieldErrors) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export const notFound = (message = 'Not found') =>
  new AppError(ERROR_CODES.NOT_FOUND, message)

export const forbidden = (message = 'You cannot do this') =>
  new AppError(ERROR_CODES.FORBIDDEN, message)

export const conflict = (message: string) =>
  new AppError(ERROR_CODES.CONFLICT, message)
