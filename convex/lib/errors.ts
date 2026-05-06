import { ConvexError, type Value } from 'convex/values';
import {
  ERROR_CODES,
  type ErrorCode,
  isKnownErrorCode
} from '../../src/lib/shared/errors';

export { ERROR_CODES, isKnownErrorCode, type ErrorCode };


export type AppErrorData = {
  code: ErrorCode;
  [key: string]: Value | undefined;
};


export class AppError extends ConvexError<AppErrorData> {
  constructor(code: ErrorCode) {
    super({ code });
    this.name = 'AppError';
  }

  get code(): ErrorCode {
    return this.data.code;
  }
}



export function isAppError(error: unknown): error is AppError {
  if (!(error instanceof ConvexError)) {
    return false;
  }

  const data = error.data as unknown;
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }

  return isKnownErrorCode((data as Partial<AppErrorData>).code);
}

export function isAppErrorWithCode<Code extends ErrorCode>(
  error: unknown,
  code: Code
): error is AppError & { data: { code: Code } } {
  return isAppError(error) && error.data.code === code;
}
