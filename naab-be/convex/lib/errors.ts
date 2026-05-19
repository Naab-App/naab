import { ConvexError, type Value } from 'convex/values';
import {
  ERROR_CODES,
  type ErrorCode,
  isKnownErrorCode,
  readErrorCode
} from '@naab/shared/errors';

export { ERROR_CODES, isKnownErrorCode, readErrorCode, type ErrorCode };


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
  return error instanceof ConvexError && readErrorCode(error) !== null;
}

export function isAppErrorWithCode<Code extends ErrorCode>(
  error: unknown,
  code: Code
): error is AppError & { data: { code: Code } } {
  return isAppError(error) && error.data.code === code;
}
