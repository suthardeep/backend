// common/src/utils/error.utils.ts

/**
 * Type guard to check if an error has a message property
 */
export function isErrorWithMessage(error: unknown): error is { message: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  );
}

/**
 * Type guard to check if an error has a stack property
 */
export function isErrorWithStack(error: unknown): error is { stack: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'stack' in error &&
    typeof (error as { stack: unknown }).stack === 'string'
  );
}

/**
 * Safely extracts error message from unknown error type
 */
export function getErrorMessage(error: unknown): string {
  if (isErrorWithMessage(error)) {
    return error.message;
  }
  return 'Unknown error occurred';
}

/**
 * Safely extracts error stack from unknown error type
 */
export function getErrorStack(error: unknown): string | undefined {
  if (isErrorWithStack(error)) {
    return error.stack;
  }
  return undefined;
}

/**
 * Type guard for array-like errors (for validation errors)
 */
export function isArrayError(error: unknown): error is Array<unknown> {
  return Array.isArray(error);
}

/**
 * Type guard for errors that might have an includes method
 */
export function hasIncludesMethod(error: unknown): error is { includes: (value: string) => boolean } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'includes' in error &&
    typeof (error as { includes: unknown }).includes === 'function'
  );
}

/**
 * Type guard for errors that might have a join method
 */
export function hasJoinMethod(error: unknown): error is { join: (separator: string) => string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'join' in error &&
    typeof (error as { join: unknown }).join === 'function'
  );
}