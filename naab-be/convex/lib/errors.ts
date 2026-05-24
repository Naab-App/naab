import { ConvexError } from 'convex/values';
import { ERROR_CODES, type ErrorCode, readErrorCode } from '@naab/shared/errors';

export { ERROR_CODES, type ErrorCode };

export class AppError extends ConvexError<{ code: ErrorCode }> {
  constructor(code: ErrorCode) {
    super({ code });
    this.name = 'AppError';
  }

  get code(): ErrorCode {
    return this.data.code;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof ConvexError && readErrorCode(error) !== null;
}

export function isAppErrorWithCode<Code extends ErrorCode>(
  error: unknown,
  code: Code
): error is AppError & { data: { code: Code } } {
  return isAppError(error) && error.data.code === code;
}
